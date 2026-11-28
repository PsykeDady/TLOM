import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ActivityPackagesContext } from "../../../context/activity-packages.context";
import { LocalizationContext } from "../../../context/localization.context";
import { MESSAGES } from "../../../i18n/messages";
import PackagesTabComponent from "./packages.tab.component";

const t = (key, values = {}) => (MESSAGES.en[key] ?? key).replace(/\{(\w+)\}/g, (match, name) => (values[name] ?? match));

const packageDefinition = {id: "healthy-lifestyle", version: 1, name: "Healthy Lifestyle", description: "Walk every day.", parameters: []};

function renderPackages(uninstallPackage) {
	render(<LocalizationContext.Provider value={{labels: MESSAGES.en, locale: "en", preference: "auto", availableLocales: ["it", "en"], setPreference: () => {}, t}}>
		<ActivityPackagesContext.Provider value={{
			catalog: [packageDefinition],
			installations: [{packageId: "healthy-lifestyle", packageVersion: 1, configuration: {}}],
			content: {currencies: [], campaigns: [], missions: [], goals: [], stores: [], storeItems: []},
			occurrences: [],
			installPackage: jest.fn(),
			uninstallPackage,
			isInstalled: () => true
		}}>
			<PackagesTabComponent />
		</ActivityPackagesContext.Provider>
	</LocalizationContext.Provider>);
}

describe("installed packages", () => {
	it("uninstalls only after an explicit confirmation", async () => {
		const uninstallPackage = jest.fn().mockResolvedValue({errors: []});
		renderPackages(uninstallPackage);

		userEvent.click(screen.getByRole("button", {name: "Uninstall"}));
		expect(screen.getByRole("alertdialog", {name: "Uninstall Healthy Lifestyle?"})).toBeTruthy();
		expect(uninstallPackage).not.toHaveBeenCalled();

		userEvent.click(screen.getByRole("button", {name: "Uninstall package"}));
		await waitFor(() => expect(uninstallPackage).toHaveBeenCalledWith("healthy-lifestyle"));
		expect(await screen.findByText("Healthy Lifestyle uninstalled.")).toBeTruthy();
	});

	it("does nothing when the confirmation is dismissed", () => {
		const uninstallPackage = jest.fn().mockResolvedValue({errors: []});
		renderPackages(uninstallPackage);

		userEvent.click(screen.getByRole("button", {name: "Uninstall"}));
		userEvent.click(screen.getByRole("button", {name: "Cancel"}));

		expect(uninstallPackage).not.toHaveBeenCalled();
		expect(screen.getByText("Installed")).toBeTruthy();
	});

	it("reports the server refusal", async () => {
		const uninstallPackage = jest.fn().mockResolvedValue({errors: ["PACKAGE_NOT_INSTALLED"]});
		renderPackages(uninstallPackage);

		userEvent.click(screen.getByRole("button", {name: "Uninstall"}));
		userEvent.click(screen.getByRole("button", {name: "Uninstall package"}));

		expect(await screen.findByRole("alert")).toBeTruthy();
		expect(screen.getByRole("alert").textContent).toBe("This package is not installed.");
	});
});
