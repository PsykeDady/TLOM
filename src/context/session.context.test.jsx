import { act, render, screen } from "@testing-library/react";
import { useContext } from "react";
import { setAccessToken } from "../api/tlom-api.client";
import SessionProvider, { SessionContext } from "./session.context";

const mockListeners = {};
const mockGetUser = jest.fn();
const mockSigninSilent = jest.fn();
const mockSigninRedirectCallback = jest.fn();

jest.mock("oidc-client-ts", () => ({
	WebStorageStateStore: jest.fn(),
	UserManager: jest.fn(() => {
		const subscribe = name => callback => {
			mockListeners[name] = callback;
			return () => { delete mockListeners[name]; };
		};
		return {
			getUser: (...args) => mockGetUser(...args),
			signinSilent: (...args) => mockSigninSilent(...args),
			signinRedirectCallback: (...args) => mockSigninRedirectCallback(...args),
			events: {
				addUserLoaded: subscribe("loaded"),
				addUserUnloaded: subscribe("unloaded"),
				addAccessTokenExpired: subscribe("expired")
			}
		};
	})
}));

jest.mock("../api/tlom-api.client", () => ({setAccessToken: jest.fn()}));

function SessionState() {
	const session = useContext(SessionContext);
	return <output>{session.ready ? session.loggedToken || (session.loginError ? "login failed" : "signed out") : "loading"}</output>;
}

const user = {access_token: "old-token", profile: {sub: "player-1"}, expired: false};

beforeEach(() => jest.clearAllMocks());

it("uses the renewed access token and clears authentication on expiry", async () => {
	mockGetUser.mockResolvedValue(user);
	render(<SessionProvider><SessionState /></SessionProvider>);
	await screen.findByText("old-token");
	expect(setAccessToken).toHaveBeenLastCalledWith("old-token");

	act(() => mockListeners.loaded({...user, access_token: "fresh-token"}));
	expect(screen.getByText("fresh-token")).toBeTruthy();
	expect(setAccessToken).toHaveBeenLastCalledWith("fresh-token");

	act(() => mockListeners.expired());
	expect(screen.getByText("signed out")).toBeTruthy();
	expect(setAccessToken).toHaveBeenLastCalledWith(null);
});

it("renews an expired stored session when a refresh token is available", async () => {
	mockGetUser.mockResolvedValue({...user, expired: true, refresh_token: "refresh-token"});
	mockSigninSilent.mockResolvedValue({...user, access_token: "fresh-token"});
	render(<SessionProvider><SessionState /></SessionProvider>);

	await screen.findByText("fresh-token");
	expect(mockSigninSilent).toHaveBeenCalledTimes(1);
	expect(setAccessToken).toHaveBeenLastCalledWith("fresh-token");
});

it("clears a rejected OIDC callback so a fresh sign-in can succeed", async () => {
	window.history.replaceState(null, "", "/?code=stale&state=old&source=test");
	try {
		mockSigninRedirectCallback.mockRejectedValueOnce(new Error("No matching state"));
		const first = render(<SessionProvider><SessionState /></SessionProvider>);
		await screen.findByText("login failed");
		expect(window.location.search).toBe("?source=test");
		first.unmount();

		window.history.replaceState(null, "", "/?code=fresh&state=new");
		mockSigninRedirectCallback.mockResolvedValueOnce(user);
		render(<SessionProvider><SessionState /></SessionProvider>);
		await screen.findByText("old-token");
		expect(window.location.search).toBe("");
		expect(mockSigninRedirectCallback).toHaveBeenCalledTimes(2);
	} finally {
		window.history.replaceState(null, "", "/");
	}
});
