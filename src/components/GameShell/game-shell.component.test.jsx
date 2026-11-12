import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LocalizationContext } from "../../context/localization.context";
import { PlayerContext } from "../../context/users.context";
import { GoalsContext } from "../../context/goals.context";
import GameShell from "./game-shell.component";
import { MESSAGES } from "../../i18n/messages";

const sections = [
	{name: "today", labelKey: "nav.today", symbol: "◈"},
	{name: "party", labelKey: "nav.party", symbol: "❖"}
];

function renderShell(overrides = {}) {
	const onSelect = jest.fn();
	const onOpenSettings = jest.fn();
	render(<LocalizationContext.Provider value={{labels: MESSAGES.en, locale: "en", preference: "auto", availableLocales: ["it", "en"], setPreference: () => {}, t: (key, values = {}) => (MESSAGES.en[key] ?? key).replace(/\{(\w+)\}/g, (match, name) => (values[name] ?? match))}}>
		<PlayerContext.Provider value={{profile: {displayName: "Aria"}, avatarAssets: [], selectAvatarAsset: () => {}}}>
			<GoalsContext.Provider value={{walletBalances: [{currency: {id: "tlom::currency::coins", symbol: "£", name: "Coins"}, balance: 7}, {currency: {id: "tlom::currency::xp", symbol: "XP", name: "Experience"}, balance: 42}], storeItems: [], currencies: [], purchases: [], ...overrides}}>
				<GameShell sections={sections} selected="today" onSelect={onSelect} onOpenSettings={onOpenSettings}>
					<p>content</p>
				</GameShell>
			</GoalsContext.Provider>
		</PlayerContext.Provider>
	</LocalizationContext.Provider>);
	return {onSelect, onOpenSettings};
}

describe("game shell navigation", () => {
	it("shows the experience bar next to the player while coins stay out of the top bar", () => {
		renderShell();
		expect(screen.getByText("42 XP")).toBeTruthy();
		expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("0");
		expect(screen.queryByText("7 £")).toBeNull();
	});

	it("opens the lateral drawer from the burger button and selects a section", () => {
		const {onSelect} = renderShell();
		expect(screen.queryByRole("button", {name: "Party"})).toBeNull();
		userEvent.click(screen.getByRole("button", {name: "Open menu"}));
		userEvent.click(screen.getByRole("button", {name: "Party"}));
		expect(onSelect).toHaveBeenCalledWith("party");
	});

	it("opens player settings by clicking the avatar instead of the menu", () => {
		const {onOpenSettings} = renderShell();
		userEvent.click(screen.getByRole("button", {name: "Player settings"}));
		expect(onOpenSettings).toHaveBeenCalled();
	});

	it("opens the wallet in a modal with coins only", () => {
		renderShell();
		userEvent.click(screen.getByRole("button", {name: "Wallet"}));
		const dialog = screen.getByRole("dialog", {name: "Wallet"});
		expect(dialog).toBeTruthy();
		expect(screen.getByText("£")).toBeTruthy();
		expect(screen.queryByText("42 XP")).toBeTruthy();
		userEvent.click(screen.getByRole("button", {name: "Close"}));
		expect(screen.queryByRole("dialog", {name: "Wallet"})).toBeNull();
	});
});

describe("responsive navigation", () => {
	afterEach(() => { delete window.matchMedia; });

	it("uses a permanent sidebar with no burger on desktop widths", () => {
		window.matchMedia = jest.fn(query => ({
			matches: query === "(min-width: 64rem)",
			media: query,
			addEventListener: () => {},
			removeEventListener: () => {}
		}));

		const {onSelect} = renderShell();

		expect(screen.queryByRole("button", {name: "Open menu"})).toBeNull();
		expect(screen.queryByRole("button", {name: "Close menu"})).toBeNull();

		userEvent.click(screen.getByRole("button", {name: "Party"}));
		expect(onSelect).toHaveBeenCalledWith("party");
	});

	it("keeps the overlay drawer on mobile widths", () => {
		renderShell();
		expect(screen.getByRole("button", {name: "Open menu"})).toBeTruthy();
		act(() => {});
		expect(screen.queryByRole("button", {name: "Party"})).toBeNull();
	});
});
