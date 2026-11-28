import { useContext, useEffect, useState } from "react";
import { LocalizationContext } from "../../context/localization.context";
import { nextQuarterHour, toLocalDateTimeInput } from "../../domain/datetime.service";

function AddTaskComponent(props) {
	const {t} = useContext(LocalizationContext);
	const [name, setName] = useState("");
	const [description, setDescription] = useState("");
	const [scheduledAt, setScheduledAt] = useState(() => toLocalDateTimeInput(nextQuarterHour()));
	const [error, setError] = useState(null);

	const delayed = Boolean(props.scheduled);

	useEffect(() => {
		const onKeyDown = event => { if (event.key === "Escape") props.onBackdropClick(); };
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [props]);

	const handleAdd = () => {
		if (!name.trim()) {
			setError(t("addtask.nameRequired"));
			return;
		}
		const date = delayed ? new Date(scheduledAt) : new Date();
		if (Number.isNaN(date.getTime())) {
			setError(t("addtask.invalidDate"));
			return;
		}
		props.onAddClick(name.trim(), description.trim(), [], date);
		props.onBackdropClick();
	};

	return <div className="modal-layer" role="presentation">
		<div className="game-modal-backdrop" onClick={() => props.onBackdropClick()} aria-hidden="true" />
		<section className="form-modal" role="dialog" aria-modal="true" aria-label={props.title}>
			<header className="form-modal__header">
				<h2>{props.title}</h2>
				<button type="button" className="icon-button" onClick={() => props.onBackdropClick()} aria-label={t("common.close")}>✕</button>
			</header>
			<label className="field">
				<span className="field__label">{t("addtask.name")}</span>
				<input type="text" value={name} onChange={event => setName(event.target.value)} placeholder={t("addtask.namePlaceholder")} />
			</label>
			<label className="field">
				<span className="field__label">{t("addtask.description")}</span>
				<textarea rows={3} value={description} onChange={event => setDescription(event.target.value)} placeholder={t("addtask.descriptionPlaceholder")} />
			</label>
			{delayed && <label className="field">
				<span className="field__label">{t("addtask.when")}</span>
				<input type="datetime-local" value={scheduledAt} onChange={event => setScheduledAt(event.target.value)} />
			</label>}
			{error && <p className="form-modal__error" role="alert">{error}</p>}
			<div className="form-modal__actions">
				<button type="button" className="game-button game-button--secondary" onClick={() => props.onBackdropClick()}>{t("common.cancel")}</button>
				<button type="button" className="game-button" onClick={handleAdd}>{t("common.add")}</button>
			</div>
		</section>
	</div>;
}

export default AddTaskComponent;
