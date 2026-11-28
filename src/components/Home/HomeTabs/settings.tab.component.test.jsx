import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LocalizationContext } from "../../../context/localization.context";
import { PlayerContext } from "../../../context/users.context";
import { SessionContext } from "../../../context/session.context";
import { MESSAGES } from "../../../i18n/messages";
import { tlomApi } from "../../../api/tlom-api.client";
import { reloadApp } from "../../../domain/reload.service";
import SettingsTabComponent from "./settings.tab.component";

jest.mock("../../../api/tlom-api.client", () => ({tlomApi: {resetAccount: jest.fn(), resetDatabase: jest.fn()}}));
jest.mock("../../../domain/reload.service", () => ({reloadApp: jest.fn()}));

const t = (key, values = {}) => (MESSAGES.en[key] ?? key).replace(/\{(\w+)\}/g, (match, name) => (values[name] ?? match));

function renderSettings() {
	const logout = jest.fn();
	render(<LocalizationContext.Provider value={{labels: MESSAGES.en, locale: "en", preference: "auto", availableLocales: ["it", "en"], setPreference: () => {}, t}}>
		<SessionContext.Provider value={{logout}}>
			<PlayerContext.Provider value={{profile: {displayName: "Aria", avatar: {selected: {}}}, avatarAssets: [], selectAvatarAsset: () => {}}}>
				<SettingsTabComponent />
			</PlayerContext.Provider>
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
