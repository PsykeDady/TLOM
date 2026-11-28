import { useContext, useState } from "react";
import { PlayerContext } from "../../../context/users.context";
import { AvatarSlot } from "../../../models/avatar.model";
import PlayerAvatar from "../../Avatar/player-avatar.component";
import { SessionContext } from "../../../context/session.context";
import { LocalizationContext } from "../../../context/localization.context";
import { tlomApi } from "../../../api/tlom-api.client";
import { reloadApp } from "../../../domain/reload.service";
import { DEV_TOOLS_ENABLED } from "../../../config/dev-tools";
import ConfirmDialog from "../../misc/confirm.dialog.component";

const LOCALE_LABELS = {auto: "settings.languageAuto", it: "settings.languageIt", en: "settings.languageEn"};

function SettingsTabComponent (){

	const {profile, avatarAssets, selectAvatarAsset} = useContext(PlayerContext);
	const {logout} = useContext(SessionContext);
	const {t, preference, setPreference, availableLocales} = useContext(LocalizationContext);
	const [pendingReset, setPendingReset] = useState(null);
	const [busy, setBusy] = useState(false);
	const [feedback, setFeedback] = useState(null);

	const appearanceSlots = [AvatarSlot.HAIR, AvatarSlot.TOP];

	const message = code => { const key = `settings.error.${code}`; const text = t(key); return text === key ? code : text; };

	const runReset = async kind => {
		setBusy(true);
		try {
			if (kind === "account") await tlomApi.resetAccount();
			else await tlomApi.resetDatabase();
			reloadApp();
		} catch (error) {
			setFeedback({warning: true, text: message(error.message)});
			setPendingReset(null);
		} finally { setBusy(false); }
	};

	return <section className="game-page">
		<p className="section-eyebrow">{t("settings.eyebrow")}</p>
		<h2 className="game-page__heading">{t("settings.title")}</h2>
		{feedback && <output className={`notice ${feedback.warning ? "notice--warning" : ""}`} role={feedback.warning ? "alert" : "status"}>{feedback.text}</output>}
		<article className="game-card player-profile">
			<PlayerAvatar avatar={profile?.avatar} avatarAssets={avatarAssets} label={`${profile?.displayName ?? "Player"} avatar`} variant="profile" />
			<div><h3>{profile?.displayName ?? "Player"}</h3><p className="muted">{t("settings.profileHint")}</p></div>
		</article>
		<section className="game-card">
			<h3>{t("settings.language")}</h3>
			<p className="muted">{t("settings.languageHint")}</p>
			<div className="option-group" role="group" aria-label={t("settings.language")}>
				{["auto", ...availableLocales].map(option => <button
					type="button"
					key={option}
					className="option-button"
					onClick={() => setPreference(option)}
					aria-pressed={(preference || "auto") === option}
				>{t(LOCALE_LABELS[option] ?? option)}</button>)}
			</div>
		</section>
		<section className="game-card">
			<h3>{t("settings.appearance")}</h3>
			{appearanceSlots.map(slot => <div className="appearance-choice" key={slot}>
				<h4>{slot === AvatarSlot.HAIR ? t("settings.hair") : t("settings.outfit")}</h4>
				<div className="appearance-choice__options">{avatarAssets.filter(asset => asset.slot === slot).map(asset => <button type="button" className="game-button game-button--secondary" key={asset.id} onClick={() => selectAvatarAsset(slot, asset.id)} aria-pressed={profile?.avatar?.selected?.[slot] === asset.id}>{asset.label}{profile?.avatar?.selected?.[slot] === asset.id ? ` · ${t("common.selected")}` : ""}</button>)}</div>
			</div>)}
		</section>
		<section className="game-card">
			<h3>{t("settings.account")}</h3>
			<button type="button" className="game-button game-button--secondary" onClick={logout}>{t("settings.signOut")}</button>
		</section>
		<section className="game-card danger-zone">
			<div className="split-line">
				<h3>{t("settings.dangerZone")}</h3>
				<span className="status-badge status-badge--skipped">{t("settings.dangerBadge")}</span>
			</div>
			<p className="muted">{t("settings.resetAccountHint")}</p>
			<div className="task-actions">
				<button type="button" className="game-button game-button--danger" onClick={() => setPendingReset("account")}>{t("settings.resetAccount")}</button>
			</div>
		</section>
		{DEV_TOOLS_ENABLED && <section className="game-card danger-zone">
			<div className="split-line">
				<h3>{t("settings.devZone")}</h3>
				<span className="status-badge status-badge--reminder">{t("settings.devBadge")}</span>
			</div>
			<p className="muted">{t("settings.resetDatabaseHint")}</p>
			<div className="task-actions">
				<button type="button" className="game-button game-button--danger" onClick={() => setPendingReset("database")}>{t("settings.resetDatabase")}</button>
			</div>
		</section>}
		{pendingReset === "account" && <ConfirmDialog
			title={t("settings.resetAccountConfirm")}
			message={t("settings.resetAccountHint")}
			warning={t("settings.resetAccountWarning")}
			confirmLabel={t("settings.resetAccountAction")}
			destructive
			busy={busy}
			onConfirm={() => runReset("account")}
			onCancel={() => setPendingReset(null)}
		/>}
		{pendingReset === "database" && <ConfirmDialog
			title={t("settings.resetDatabaseConfirm")}
			message={t("settings.resetDatabaseHint")}
			warning={t("settings.resetDatabaseWarning")}
			confirmLabel={t("settings.resetDatabaseAction")}
			destructive
			busy={busy}
			onConfirm={() => runReset("database")}
			onCancel={() => setPendingReset(null)}
		/>}
	</section>;
} export default SettingsTabComponent
