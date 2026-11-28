import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LocalizationContext } from "../../../context/localization.context";
import PlayerProvider, { PlayerContext } from "../../../context/users.context";
import { SessionContext } from "../../../context/session.context";
import { MESSAGES } from "../../../i18n/messages";
import { tlomApi } from "../../../api/tlom-api.client";
import { reloadApp } from "../../../domain/reload.service";
import SettingsTabComponent from "./settings.tab.component";

jest.mock("../../../api/tlom-api.client", () => ({tlomApi: {resetAccount: jest.fn(), resetDatabase: jest.fn(),
	me: jest.fn(), avatarCatalog: jest.fn(), updateAvatar: jest.fn()}}));
jest.mock("../../../domain/reload.service", () => ({reloadApp: jest.fn()}));

const t = (key, values = {}) => (MESSAGES.en[key] ?? key).replace(/\{(\w+)\}/g, (match, name) => (values[name] ?? match));

function renderSettings(Provider = PlayerContext.Provider) {
	const logout = jest.fn();
	render(<LocalizationContext.Provider value={{labels: MESSAGES.en, locale: "en", preference: "auto", availableLocales: ["it", "en"], setPreference: () => {}, t}}>
		<SessionContext.Provider value={{logout}}>
			<Provider value={{profile: {displayName: "Aria", avatar: {selected: {}}}, avatarAssets: [], selectAvatarAsset: () => {}}}>
				<SettingsTabComponent />
			</Provider>
		</SessionContext.Provider>
	</LocalizationContext.Provider>);
	return {logout};
}

describe("player settings danger zone", () => {
	beforeEach(() => {
		jest.clearAllMocks();
		tlomApi.resetAccount.mockResolvedValue(null);
		tlomApi.resetDatabase.mockResolvedValue(null);
	});

	it("keeps the profile and signs out from the account card", () => {
		const {logout} = renderSettings();
		expect(screen.getByText("Aria")).toBeTruthy();
		userEvent.click(screen.getByRole("button", {name: "Sign out"}));
		expect(logout).toHaveBeenCalled();
	});

	it("resets the account only after an explicit confirmation", async () => {
		renderSettings();
		expect(tlomApi.resetAccount).not.toHaveBeenCalled();

		userEvent.click(screen.getByRole("button", {name: "Reset my progress"}));
		expect(screen.getByRole("alertdialog", {name: "Reset all your progress?"})).toBeTruthy();
		expect(tlomApi.resetAccount).not.toHaveBeenCalled();

		userEvent.click(screen.getByRole("button", {name: "Erase my progress"}));
		await waitFor(() => expect(tlomApi.resetAccount).toHaveBeenCalledTimes(1));
		await waitFor(() => expect(reloadApp).toHaveBeenCalledTimes(1));
	});

	it("cancels the account reset without touching the server", () => {
		renderSettings();

		userEvent.click(screen.getByRole("button", {name: "Reset my progress"}));
		userEvent.click(screen.getByRole("button", {name: "Cancel"}));

		expect(screen.queryByRole("alertdialog")).toBeNull();
		expect(tlomApi.resetAccount).not.toHaveBeenCalled();
		expect(reloadApp).not.toHaveBeenCalled();
	});

	it("shows the server refusal instead of reloading when the reset fails", async () => {
		tlomApi.resetAccount.mockRejectedValue(new Error("API_REQUEST_FAILED"));
		renderSettings();

		userEvent.click(screen.getByRole("button", {name: "Reset my progress"}));
		userEvent.click(screen.getByRole("button", {name: "Erase my progress"}));

		await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("The server did not answer. Try again."));
		expect(reloadApp).not.toHaveBeenCalled();
	});

	it("empties the database only after a second confirmation in development builds", async () => {
		renderSettings();
		expect(screen.getByText("Dev only")).toBeTruthy();

		userEvent.click(screen.getByRole("button", {name: "Reset the whole database"}));
		expect(screen.getByRole("alertdialog", {name: "Empty the database?"})).toBeTruthy();
		expect(tlomApi.resetDatabase).not.toHaveBeenCalled();

		userEvent.click(screen.getByRole("button", {name: "Erase the database"}));
		await waitFor(() => expect(tlomApi.resetDatabase).toHaveBeenCalledTimes(1));
		await waitFor(() => expect(reloadApp).toHaveBeenCalledTimes(1));
	});
});

describe("avatar editor recovery", () => {
	const player = {id: "aria", displayName: "Aria", avatar: {body: "body-default", eyes: "eyes-green"}};
	const catalog = {slots: [
		{id: "BODY", label: "Base body", assets: [{id: "body-soldier", label: "Base Soldier", svg: "<svg/>"}]},
		{id: "EYES", label: "Eyes", assets: [{id: "eyes-green", label: "Green", svg: "<svg/>"}]},
		{id: "TOP", label: "Upper outfit", assets: [
			{id: "top-soldier", label: "Soldier", svg: "<svg/>"},
			{id: "top-apprentice", label: "Apprentice robe", svg: "<svg/>"}
		]},
		{id: "LOWER", label: "Lower outfit", assets: [{id: "lower-farmer", label: "Trousers", svg: "<svg/>"}]}
	]};
	beforeEach(() => {
		jest.clearAllMocks();
		tlomApi.me.mockResolvedValue(player);
		tlomApi.avatarCatalog.mockResolvedValue(catalog);
		tlomApi.updateAvatar.mockImplementation(avatar => Promise.resolve({...player, avatar}));
	});

	it("keeps the options in a separate dialog with a character preview", async () => {
		renderSettings(PlayerProvider);
		expect(screen.queryByRole("button", {name: "Soldier"})).toBeNull();
		userEvent.click(screen.getByRole("button", {name: "Edit avatar"}));

		const dialog = screen.getByRole("dialog", {name: "Edit avatar"});
		expect(await within(dialog).findByRole("button", {name: "Soldier"})).toBeTruthy();
		expect(within(dialog).getByRole("img", {name: "Avatar preview"})).toBeTruthy();
		expect(within(dialog).queryByRole("button", {name: "Base Soldier"})).toBeNull();

		userEvent.click(within(dialog).getByRole("button", {name: "Close"}));
		expect(screen.queryByRole("dialog", {name: "Edit avatar"})).toBeNull();
	});

	it("shows the profile even when the catalog fails and loads the editor on retry", async () => {
		tlomApi.avatarCatalog.mockRejectedValueOnce(new Error("API_REQUEST_FAILED"));
		renderSettings(PlayerProvider);
		userEvent.click(screen.getByRole("button", {name: "Edit avatar"}));

		expect(await screen.findByText("Aria")).toBeTruthy();
		expect(await screen.findByText(MESSAGES.en["settings.avatarLoadError"])).toBeTruthy();
		userEvent.click(screen.getByRole("button", {name: "Retry"}));
		expect(await screen.findByRole("button", {name: "Soldier"})).toBeTruthy();
	});

	it("overwrites a legacy avatar while preserving available saved parts", async () => {
		renderSettings(PlayerProvider);
		userEvent.click(screen.getByRole("button", {name: "Edit avatar"}));
		const soldier = await screen.findByRole("button", {name: "Soldier"});
		expect(screen.getByText(MESSAGES.en["settings.avatarResetHint"])).toBeTruthy();

		userEvent.click(soldier);
		await waitFor(() => expect(soldier.getAttribute("aria-pressed")).toBe("true"));
		expect(tlomApi.updateAvatar).toHaveBeenCalledWith(expect.objectContaining({
			top: "top-soldier", eyes: "eyes-green", hair: "hair-short", weapon: "weapon-none"
		}));
	});

	it("temporarily disables trousers for robes and restores the saved selection", async () => {
		renderSettings(PlayerProvider);
		userEvent.click(screen.getByRole("button", {name: "Edit avatar"}));
		const trousers = await screen.findByRole("button", {name: "Trousers"});
		const robe = screen.getByRole("button", {name: "Apprentice robe"});

		userEvent.click(robe);
		expect(await screen.findByText(MESSAGES.en["settings.avatarLowerCovered"])).toBeTruthy();
		expect(trousers.disabled).toBe(true);
		expect(tlomApi.updateAvatar).toHaveBeenCalledWith(expect.objectContaining({top: "top-apprentice", lower: "lower-farmer"}));

		userEvent.click(screen.getByRole("button", {name: "Soldier"}));
		await waitFor(() => expect(trousers.disabled).toBe(false));
		expect(trousers.getAttribute("aria-pressed")).toBe("true");
	});

	it("unlocks the editor after a failed save and allows retrying", async () => {
		tlomApi.updateAvatar.mockRejectedValueOnce(new Error("API_REQUEST_FAILED"));
		renderSettings(PlayerProvider);
		userEvent.click(screen.getByRole("button", {name: "Edit avatar"}));
		const soldier = await screen.findByRole("button", {name: "Soldier"});

		userEvent.click(soldier);
		expect(await screen.findByText(MESSAGES.en["settings.avatarSaveError"])).toBeTruthy();
		expect(soldier.disabled).toBe(false);
		expect(soldier.getAttribute("aria-pressed")).toBe("false");

		userEvent.click(soldier);
		await waitFor(() => expect(soldier.getAttribute("aria-pressed")).toBe("true"));
		expect(screen.queryByText(MESSAGES.en["settings.avatarSaveError"])).toBeNull();
	});

	it("resets only the avatar after confirmation", async () => {
		renderSettings(PlayerProvider);
		userEvent.click(screen.getByRole("button", {name: "Edit avatar"}));
		userEvent.click(await screen.findByRole("button", {name: "Reset avatar"}));
		expect(tlomApi.updateAvatar).not.toHaveBeenCalled();
		const dialog = screen.getByRole("alertdialog", {name: "Reset your avatar?"});
		await act(async () => { userEvent.click(within(dialog).getByRole("button", {name: "Reset avatar"})); });

		await waitFor(() => expect(tlomApi.updateAvatar).toHaveBeenCalledWith(expect.objectContaining({
			body: "body-farmer", eyes: "eyes-brown"
		})));
		expect(tlomApi.resetAccount).not.toHaveBeenCalled();
	});
});
