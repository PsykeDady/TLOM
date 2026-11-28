import { useContext, useEffect, useRef, useState } from "react";
import { LocalizationContext } from "../../context/localization.context";
import { PlayerContext } from "../../context/users.context";
import { coversLowerOutfit, isAvatarSelectionConforming } from "../../domain/avatar.service";
import PlayerAvatar from "./player-avatar.component";

export default function AvatarEditorModal({onClose}) {
	const {t} = useContext(LocalizationContext);
	const {profile, avatarAssets, avatarCatalog, avatarLoadFailed, reloadAvatarEditor, selectAvatarAsset, resetAvatar} = useContext(PlayerContext);
	const dialogRef = useRef(null);
	const [confirmReset, setConfirmReset] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState(null);
	const ready = profile && avatarCatalog && !avatarLoadFailed;
	const lowerCovered = coversLowerOutfit(profile?.avatar);
	const needsReset = ready && !isAvatarSelectionConforming(profile.avatar, avatarAssets);

	useEffect(() => {
		const dialog = dialogRef.current;
		if (typeof dialog.showModal === "function") dialog.showModal();
		else dialog.setAttribute("open", "");
		return () => {
			if (typeof dialog.close === "function") dialog.close();
		};
	}, []);

	const close = () => {
		if (busy) return;
		if (confirmReset) setConfirmReset(false);
		else onClose();
	};

	const save = async (change, errorKey) => {
		setBusy(true);
		setError(null);
		try {
			await change();
			setConfirmReset(false);
		} catch (_) {
			setError(errorKey);
		} finally {
			setBusy(false);
		}
	};

	return <dialog ref={dialogRef} className="avatar-editor" aria-labelledby="avatar-editor-title"
		onCancel={event => { event.preventDefault(); close(); }}>
		<header className="avatar-editor__header">
			<h2 id="avatar-editor-title">{t("settings.avatarEdit")}</h2>
			<button type="button" className="icon-button" disabled={busy} onClick={close} aria-label={t("common.close")}>✕</button>
		</header>
		{busy && <p className="avatar-editor__status" role="status">{t("settings.avatarSaving")}</p>}
		{error && <p className="avatar-editor__status notice--warning" role="alert">{t(error)}</p>}
		<div className="avatar-editor__layout">
			<div className="avatar-editor__preview">
				<PlayerAvatar avatar={profile?.avatar} avatarAssets={avatarAssets} label={t("settings.avatarPreview")} variant="editor" />
			</div>
			<div className="avatar-editor__controls">
				{avatarLoadFailed && <div role="alert">
					<p>{t("settings.avatarLoadError")}</p>
					<button type="button" className="game-button game-button--secondary" onClick={reloadAvatarEditor}>{t("settings.avatarRetry")}</button>
				</div>}
				{!avatarLoadFailed && !ready && <p role="status">{t("settings.avatarLoading")}</p>}
				{ready && confirmReset && <section role="alertdialog" aria-label={t("settings.avatarResetConfirm")}>
					<h3>{t("settings.avatarResetConfirm")}</h3>
					<p>{t("settings.avatarResetWarning")}</p>
					<div className="option-group">
						<button type="button" className="game-button game-button--secondary" disabled={busy} onClick={() => setConfirmReset(false)}>{t("common.cancel")}</button>
						<button type="button" className="game-button game-button--danger" disabled={busy} onClick={() => save(resetAvatar, "settings.avatarResetError")}>{t("settings.avatarResetAction")}</button>
					</div>
				</section>}
				{ready && !confirmReset && <>
					{needsReset && <p className="notice notice--warning" role="alert">{t("settings.avatarResetHint")}</p>}
					{avatarCatalog.slots.filter(slot => slot.id !== "BODY").map(slot => <div className="appearance-choice" key={slot.id}>
						<h3>{t(slot.labelKey ?? slot.label)}</h3>
						{slot.id === "LOWER" && lowerCovered && <p className="muted">{t("settings.avatarLowerCovered")}</p>}
						<div className="appearance-choice__options">{avatarAssets.filter(asset => asset.slot === slot.id).map(asset => <button
							type="button"
							className="avatar-choice"
							key={asset.id}
							disabled={busy || (slot.id === "LOWER" && lowerCovered)}
							onClick={() => save(() => selectAvatarAsset(slot.id, asset.id), "settings.avatarSaveError")}
							aria-pressed={profile.avatar.selected[slot.id] === asset.id}
						>
							<img src={asset.src} alt="" />
							<span>{t(asset.labelKey ?? asset.label)}</span>
						</button>)}</div>
					</div>)}
				</>}
			</div>
		</div>
		{ready && <footer className="avatar-editor__footer">
			<button type="button" className="game-button game-button--secondary" disabled={busy || confirmReset} onClick={() => { setError(null); setConfirmReset(true); }}>{t("settings.avatarResetAction")}</button>
		</footer>}
	</dialog>;
}
