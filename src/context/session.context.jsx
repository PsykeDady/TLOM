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

export const SessionContext = React.createContext({
		firstTime :true,
		loggedToken:"",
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

	useEffect(() => {
		let active = true;
		const session = new URLSearchParams(window.location.search).has("code")
			? (signinCallback ||= oidc.signinRedirectCallback().then(currentUser => {
				window.history.replaceState({}, document.title, window.location.pathname);
				return currentUser;
			}))
			: oidc.getUser();
		session.then(currentUser => {
			if (!active || !currentUser || currentUser.expired) return;
			setUser(currentUser.profile.preferred_username || currentUser.profile.sub);
			setToken(currentUser.access_token);
			setAccessToken(currentUser.access_token);
			setStatus(StatusConstants.STATUS_HOME);
		}).finally(() => { if (active) setReady(true); });
		return () => { active = false; };
	}, []);

	let login = () => oidc.signinRedirect();
	
	let logout = async () => {
		setUser("")
		setToken("")
		setAccessToken("");
		setStatus(StatusConstants.STATUS_INITIAL)
		await oidc.signoutRedirect();
	}

	let logged = () => {
		return user!=="" || token !== ""; 
	}

	return <SessionContext.Provider value={{
			firstTime :true,
			loggedToken:token,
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