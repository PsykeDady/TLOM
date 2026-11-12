import { useContext, useState } from "react";
import { GoalsContext } from "../../context/goals.context";
import { LocalizationContext } from "../../context/localization.context";
import { PlayerContext } from "../../context/users.context";
import PlayerAvatar from "../Avatar/player-avatar.component";
import { splitWalletBalances } from "../../domain/wallet.service";
import { DESKTOP_QUERY, useMediaQuery } from "../../hooks/use-media-query";
import NavDrawer from "./nav.drawer.component";
import WalletModal from "./wallet.modal.component";

export function PlayerStatus({menuOpen, onOpenMenu, onOpenSettings, onOpenWallet, persistentNav = false}) {
	const {profile, avatarAssets} = useContext(PlayerContext);
	const {walletBalances} = useContext(GoalsContext);
	const {t} = useContext(LocalizationContext);
	const {experienceBalance} = splitWalletBalances(walletBalances);

	return <header className="topbar">
		{!persistentNav && <button type="button" className="topbar__menu" onClick={onOpenMenu} aria-label={t("nav.menu")} aria-expanded={menuOpen}>☰</button>}
		<button type="button" className="topbar__player" onClick={onOpenSettings} aria-label={t("nav.settings")}>
			<PlayerAvatar avatar={profile?.avatar} avatarAssets={avatarAssets} label={`${profile?.displayName ?? "Player"} avatar`} />
			<span className="topbar__identity">
				<span className="topbar__name">{profile?.displayName ?? "Player"}</span>
				<span className="xp-meter" aria-label={`${t("player.xp")}: ${experienceBalance} XP`}>
					<span className="xp-meter__bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" title={t("player.levelSoon")}><span className="xp-meter__fill" style={{width: "0%"}} /></span>
					<span className="xp-meter__value">{t("player.xpValue", {amount: experienceBalance})}</span>
				</span>
			</span>
		</button>
		<button type="button" className="topbar__wallet" onClick={onOpenWallet}>{t("wallet.open")}</button>
	</header>;
}

function GameShell({sections, selected, onSelect, onOpenSettings, children}) {
	const [menuOpen, setMenuOpen] = useState(false);
	const [walletOpen, setWalletOpen] = useState(false);
	const persistentNav = useMediaQuery(DESKTOP_QUERY);

	return <main className="game-shell">
		<div className="game-shell__frame">
			<PlayerStatus
				menuOpen={menuOpen}
				persistentNav={persistentNav}
				onOpenMenu={() => setMenuOpen(true)}
				onOpenSettings={onOpenSettings}
				onOpenWallet={() => setWalletOpen(true)}
			/>
			<div className="game-shell__content">{children}</div>
			<NavDrawer
				open={menuOpen}
				persistent={persistentNav}
				sections={sections}
				selected={selected}
				onSelect={onSelect}
				onClose={() => setMenuOpen(false)}
			/>
			<WalletModal open={walletOpen} onClose={() => setWalletOpen(false)} />
		</div>
	</main>;
}

export default GameShell;
