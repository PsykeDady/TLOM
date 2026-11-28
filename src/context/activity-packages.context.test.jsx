import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ActivityPackagesProvider, { ActivityPackagesContext } from "./activity-packages.context";
import { tlomApi } from "../api/tlom-api.client";

jest.mock("../api/tlom-api.client", () => ({
	tlomApi: {
		packages: jest.fn(),
		journey: jest.fn(),
		stores: jest.fn(),
		installPackage: jest.fn(),
		uninstallPackage: jest.fn()
	}
}));

const journey = (installed = true) => ({
	installations: installed ? [{packageId: "healthy-lifestyle", packageVersion: 1, configuration: {}}] : [],
	currencies: [],
	campaigns: [],
	missions: [],
	goals: [],
	occurrences: installed ? [{id: "occurrence-1", goalId: "healthy-lifestyle::goal::daily-walk", status: "PENDING"}] : []
});

let captured;

function Consumer() {
	return <ActivityPackagesContext.Consumer>{value => {
		captured = value;
		return <button type="button" onClick={() => value.uninstallPackage("healthy-lifestyle")}>uninstall</button>;
	}}</ActivityPackagesContext.Consumer>;
}

function renderProvider() {
	render(<ActivityPackagesProvider><Consumer /></ActivityPackagesProvider>);
}

describe("activity packages provider", () => {
	beforeEach(() => {
		jest.clearAllMocks();
		tlomApi.packages.mockResolvedValue([]);
		tlomApi.journey.mockResolvedValue(journey());
		tlomApi.stores.mockResolvedValue({stores: [], storeItems: []});
	});

	it("refreshes journey and stores after an uninstall", async () => {
		tlomApi.uninstallPackage.mockResolvedValue(null);
		renderProvider();
		await waitFor(() => expect(captured.installations).toHaveLength(1));

		tlomApi.journey.mockResolvedValue(journey(false));
		userEvent.click(screen.getByRole("button", {name: "uninstall"}));

		await waitFor(() => expect(tlomApi.uninstallPackage).toHaveBeenCalledWith("healthy-lifestyle"));
		await waitFor(() => expect(captured.installations).toHaveLength(0));
		expect(captured.occurrences).toHaveLength(0);
		expect(tlomApi.journey).toHaveBeenCalledTimes(2);
		expect(tlomApi.stores).toHaveBeenCalledTimes(2);
	});

	it("keeps the installation and reports the error when the server refuses", async () => {
		tlomApi.uninstallPackage.mockRejectedValue(new Error("PACKAGE_NOT_INSTALLED"));
		renderProvider();
		await waitFor(() => expect(captured.installations).toHaveLength(1));

		let result;
		await act(async () => { result = await captured.uninstallPackage("healthy-lifestyle"); });

		expect(result.errors).toEqual(["PACKAGE_NOT_INSTALLED"]);
		expect(captured.installations).toHaveLength(1);
		expect(tlomApi.journey).toHaveBeenCalledTimes(1);
	});
});
