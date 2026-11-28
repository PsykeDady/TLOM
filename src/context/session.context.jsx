import React,{ useEffect, useState } from "react";
import { UserManager, WebStorageStateStore } from "oidc-client-ts";
import StatusConstants from "../constants/status.const";
import { setAccessToken } from "../api/tlom-api.client";

const oidc = new UserManager({
	authority: process.env.REACT_APP_TLOM_OIDC_AUTHORITY || "http://localhost:8180/realms/tlom",
	client_id: process.env.REACT_APP_TLOM_OIDC_CLIENT_ID || "tlom-react",
	redirect_uri: window.location.origin,
	post_logout_redirect_uri: window.location.origin,
	response_type: "code",
	scope: "openid profile",
	userStore: new WebStorageStateStore({store: window.sessionStorage})
});
let signinCallback;

function finishSigninRedirect() {
	return signinCallback ||= oidc.signinRedirectCallback().finally(() => {
		const url = new URL(window.location.href);
		for (const key of ["code", "state", "session_state", "iss", "error", "error_description", "error_uri"]) {
			url.searchParams.delete(key);
		}
		window.history.replaceState(window.history.state, document.title, url);
		signinCallback = undefined;
	});
}

export const SessionContext = React.createContext({
		firstTime :true,
		loggedToken:"",
		loginError:false,
		loggedUser:"",
		login: () => {},
		logout: () => {},
		logged:false,
		ready:false,
		status:StatusConstants.STATUS_INITIAL, /* last application page */
});


function SessionProvider (props) {

	let [user,setUser] = useState ("");
	let [token,setToken] = useState ("");
	let [status, setStatus] = useState(StatusConstants.STATUS_INITIAL);
	let [ready, setReady] = useState(false);
	const [loginError, setLoginError] = useState(false);

	useEffect(() => {
		let active = true;
		const clearSession = () => {
			if (!active) return;
			setUser("");
			setToken("");
			setAccessToken(null);
			setStatus(StatusConstants.STATUS_INITIAL);
		};
		const loadSession = currentUser => {
			if (!active || !currentUser || currentUser.expired) return;
			setAccessToken(currentUser.access_token);
			setUser(currentUser.profile.preferred_username || currentUser.profile.sub);
			setToken(currentUser.access_token);
			setStatus(StatusConstants.STATUS_HOME);
		};

		const removeLoaded = oidc.events.addUserLoaded(loadSession);
		const removeUnloaded = oidc.events.addUserUnloaded(clearSession);
		const removeExpired = oidc.events.addAccessTokenExpired(clearSession);

		const query = new URLSearchParams(window.location.search);
		const returningFromLogin = query.has("code") || (query.has("error") && query.has("state"));
		const session = returningFromLogin
			? finishSigninRedirect()
			: oidc.getUser().then(currentUser => currentUser?.expired && currentUser.refresh_token
				? oidc.signinSilent()
				: currentUser);
		session.then(loadSession).catch(() => {
			clearSession();
			if (active && returningFromLogin) setLoginError(true);
		}).finally(() => { if (active) setReady(true); });

		return () => {
			active = false;
			removeLoaded();
			removeUnloaded();
			removeExpired();
		};
	}, []);

	const login = async () => {
		setLoginError(false);
		try {
			await oidc.signinRedirect();
		} catch (_) {
			setLoginError(true);
		}
	};

	let logout = async () => {
		setUser("");
		setToken("");
		setAccessToken(null);
		setStatus(StatusConstants.STATUS_INITIAL);
		await oidc.signoutRedirect();
	};

	let logged = () => {
		return user!=="" || token !== ""; 
	}

	return <SessionContext.Provider value={{
			firstTime :true,
			loggedToken:token,
			loginError,
			loggedUser:user,
			login: login, 
			logout: logout,
			logged:logged,
			ready:ready,
			status:status, /* last application page */
		}}>
		{props.children}
	</SessionContext.Provider>; 
} export default SessionProvider; 