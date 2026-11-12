import { useContext, useEffect } from "react";
import { LocalizationContext } from "../../context/localization.context";

export default function NavDrawer({open, sections, selected, onSelect, onClose, persistent = false}) {
	const {t} = useContext(LocalizationContext);

	useEffect(() => {
		if (!open || persistent) return undefined;
		const onKeyDown = event => { if (event.key === "Escape") onClose(); };
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [open, onClose, persistent]);

	const handleSelect = name => {
		onSelect(name);
		if (!persistent) onClose();
	};

	return <>
		{open && !persistent && <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />}
		<nav
			className={`nav-drawer${open ? " nav-drawer--open" : ""}${persistent ? " nav-drawer--persistent" : ""}`}
			aria-label={t("nav.sections")}
			aria-hidden={persistent ? undefined : !open}
		>
			<div className="nav-drawer__header">
				<span className="section-eyebrow">{t("nav.sections")}</span>
				{!persistent && <button type="button" className="icon-button" onClick={onClose} aria-label={t("nav.close")}>✕</button>}
			</div>
			<div className="nav-drawer__scroll" tabIndex={open || persistent ? 0 : -1}>
				{sections.filter(section => !section.hidden).map(section => <button
					type="button"
					key={section.name}
					className="nav-drawer__item"
					onClick={() => handleSelect(section.name)}
					aria-current={selected === section.name ? "page" : undefined}
				>
					<span className="nav-drawer__symbol" aria-hidden="true">{section.symbol}</span>
					<span>{t(section.labelKey)}</span>
				</button>)}
			</div>
			<p className="nav-drawer__footer">{t("app.name")}</p>
		</nav>
	</>;
}
