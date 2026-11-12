import { useContext } from "react";
import { PlayerContext } from "../../../context/users.context";
import { AvatarSlot } from "../../../models/avatar.model";
import PlayerAvatar from "../../Avatar/player-avatar.component";
import { SessionContext } from "../../../context/session.context";
import { LocalizationContext } from "../../../context/localization.context";

const LOCALE_LABELS = {auto: "settings.languageAuto", it: "settings.languageIt", en: "settings.languageEn"};

function SettingsTabComponent (){

	const {profile, avatarAssets, selectAvatarAsset} = useContext(PlayerContext);
	const {logout} = useContext(SessionContext);
	const {t, preference, setPreference, availableLocales} = useContext(LocalizationContext);

	const appearanceSlots = [AvatarSlot.HAIR, AvatarSlot.TOP];

	return <section className="game-page">
		<p className="section-eyebrow">{t("settings.eyebrow")}</p>
		<h2 className="game-page__heading">{t("settings.title")}</h2>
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
	</section>;
} export default SettingsTabComponent
