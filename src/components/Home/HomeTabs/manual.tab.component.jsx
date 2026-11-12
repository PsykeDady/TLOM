import { useContext, useMemo, useState } from "react";
import { LocalizationContext } from "../../../context/localization.context";
import { MANUAL_SECTIONS } from "../../../content/manual.content";
import { countManualEntries, searchManual } from "../../../domain/manual.service";

function ManualTabComponent () {
	const {t, locale} = useContext(LocalizationContext);
	const [query, setQuery] = useState("");
	const sections = useMemo(() => searchManual(MANUAL_SECTIONS, query, locale), [query, locale]);
	const total = countManualEntries(MANUAL_SECTIONS);

	return <section className="game-page">
		<p className="section-eyebrow">{t("manual.eyebrow")}</p>
		<h2 className="game-page__heading">{t("manual.title")}</h2>
		<p className="game-page__intro">{t("manual.intro", {count: total})}</p>
		<label className="search-field">
			<span className="search-field__label">{t("manual.searchLabel")}</span>
			<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={t("manual.searchPlaceholder")} />
		</label>
		{sections.length === 0 && <div className="game-card empty-state">{t("manual.empty")}</div>}
		<div className="card-grid card-grid--wide">{sections.map(section => <section className="game-card manual-section" key={section.id}>
			<h3>{section.title?.[locale] ?? section.title?.en}</h3>
			{section.entries.map(entry => <article className="manual-entry" key={entry.id}>
				<h4>{entry.title?.[locale] ?? entry.title?.en}</h4>
				<p className="muted">{entry.body?.[locale] ?? entry.body?.en}</p>
			</article>)}
		</section>)}</div>
	</section>;
}

export default ManualTabComponent;
