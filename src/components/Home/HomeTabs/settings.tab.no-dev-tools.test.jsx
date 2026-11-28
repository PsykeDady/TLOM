import { render, screen } from "@testing-library/react";
import { LocalizationContext } from "../../../context/localization.context";
import { PlayerContext } from "../../../context/users.context";
import { SessionContext } from "../../../context/session.context";
import { MESSAGES } from "../../../i18n/messages";
import SettingsTabComponent from "./settings.tab.component";

jest.mock("../../../config/dev-tools", () => ({DEV_TOOLS_ENABLED: false}));

const t = (key, values = {}) => (MESSAGES.en[key] ?? key).replace(/\{(\w+)\}/g, (match, name) => (values[name] ?? match));

describe("player settings in production builds", () => {
	it("never offers the database reset while keeping the account reset", () => {
		render(<LocalizationContext.Provider value={{labels: MESSAGES.en, locale: "en", preference: "auto", availableLocales: ["it", "en"], setPreference: () => {}, t}}>
			<SessionContext.Provider value={{logout: () => {}}}>
				<PlayerContext.Provider value={{profile: {displayName: "Aria", avatar: {selected: {}}}, avatarAssets: [], selectAvatarAsset: () => {}}}>
					<SettingsTabComponent />
				</PlayerContext.Provider>
			</SessionContext.Provider>
		</LocalizationContext.Provider>);

		expect(screen.getByRole("button", {name: "Reset my progress"})).toBeTruthy();
		expect(screen.queryByRole("button", {name: "Reset the whole database"})).toBeNull();
		expect(screen.queryByText("Dev only")).toBeNull();
	});
});
