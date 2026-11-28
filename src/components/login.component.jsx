import React, { useContext } from "react";
import { SessionContext } from "../context/session.context";
import { browserLanguages, detectLocale, translate } from "../i18n/messages";

function LoginComponent () {

	const sessionContext = useContext(SessionContext);
	const t = (key, values) => translate(detectLocale(browserLanguages()), key, values);

	return <main className="login-screen">
		<section className="game-card login-card">
			<p className="section-eyebrow">{t("app.name")}</p>
			<h1 className="game-page__heading">{t("login.title")}</h1>
			<p className="muted">{t("login.hint")}</p>
			{sessionContext.loginError && <p className="notice notice--warning" role="alert">{t("login.failed")}</p>}
			<button type="button" className="game-button" onClick={sessionContext.login}>{t("login.signIn")}</button>
		</section>
	</main>;
} export default LoginComponent;
