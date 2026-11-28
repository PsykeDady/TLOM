import { useContext, useEffect } from "react";
import { LocalizationContext } from "../../context/localization.context";

function ConfirmDialog({title, message, warning, confirmLabel, destructive = false, busy = false, onConfirm, onCancel}) {
	const {t} = useContext(LocalizationContext);

	useEffect(() => {
		const onKeyDown = event => { if (event.key === "Escape") onCancel(); };
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [onCancel]);

	return <div className="modal-layer confirm-dialog-layer">
		<div className="game-modal-backdrop confirm-dialog-backdrop" onClick={onCancel} aria-hidden="true" />
		<section className="form-modal confirm-dialog" role="alertdialog" aria-modal="true" aria-label={title}>
			<header className="form-modal__header">
				<h2>{title}</h2>
				<button type="button" className="icon-button" onClick={onCancel} aria-label={t("common.close")}>✕</button>
			</header>
			{message && <p>{message}</p>}
			{warning && <p className="confirm-dialog__warning" role="note">{warning}</p>}
			<div className="form-modal__actions">
				<button type="button" className="game-button game-button--secondary" onClick={onCancel} disabled={busy}>{t("common.cancel")}</button>
				<button type="button" className={`game-button${destructive ? " game-button--danger" : ""}`} onClick={onConfirm} disabled={busy}>{confirmLabel}</button>
			</div>
		</section>
	</div>;
}

export default ConfirmDialog;
