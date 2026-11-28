import { useContext, useMemo, useState } from "react";
import { ActivityPackagesContext } from "../../../context/activity-packages.context";
import { LocalizationContext } from "../../../context/localization.context";
import PackageConfigurationForm from "../../Packages/package-configuration-form.component";
import ConfirmDialog from "../../misc/confirm.dialog.component";

function normalize(value) {
	return (value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function PackagesTabComponent () {
	const {catalog, installations, isInstalled, installPackage, uninstallPackage} = useContext(ActivityPackagesContext);
	const {t} = useContext(LocalizationContext);
	const [query, setQuery] = useState("");
	const [configuringPackage, setConfiguringPackage] = useState(null);
	const [confirmingPackage, setConfirmingPackage] = useState(null);
	const [busy, setBusy] = useState(false);
	const [feedback, setFeedback] = useState(null);

	const visiblePackages = useMemo(() => {
		const needle = normalize(query.trim());
		if (!needle) return catalog;
		return catalog.filter(packageDefinition => normalize(`${packageDefinition.name} ${packageDefinition.description}`).includes(needle));
	}, [catalog, query]);

	const friendlyError = code => { const key = `packages.error.${code}`; const text = t(key); return text === key ? code : text; };

	const uninstall = async packageDefinition => {
		setBusy(true);
		try {
			const result = await uninstallPackage(packageDefinition.id);
			setFeedback(result.errors.length
				? {warning: true, text: friendlyError(result.errors[0])}
				: {warning: false, text: t("packages.uninstalledNotice", {name: packageDefinition.name})});
			if (!result.errors.length) setConfirmingPackage(null);
		} finally { setBusy(false); }
	};

	return <section className="game-page">
		<p className="section-eyebrow">{t("packages.eyebrow")}</p>
		<h2 className="game-page__heading">{t("packages.title")}</h2>
		<p className="game-page__intro">{t("packages.intro")}</p>
		{feedback && <output className={`notice ${feedback.warning ? "notice--warning" : ""}`} role={feedback.warning ? "alert" : "status"}>{feedback.text}</output>}
		<label className="search-field">
			<span className="search-field__label">{t("packages.searchLabel")}</span>
			<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={t("packages.searchPlaceholder")} />
		</label>
		{visiblePackages.length === 0 && <div className="game-card empty-state">{t("packages.empty")}</div>}
		<div className="card-grid">{visiblePackages.map(packageDefinition => {
			const installed = isInstalled(packageDefinition);
			const installation = installations.find(item => item.packageId === packageDefinition.id && item.packageVersion === packageDefinition.version);
			return <article className="game-card package-card" key={packageDefinition.id}>
				<div className="split-line">
					<h3>{packageDefinition.name}</h3>
					<span className="status-badge status-badge--free">{t("packages.free")}</span>
				</div>
				<p className="muted">{packageDefinition.description}</p>
				{installed
					? <><span className="package-library__installed">{t("packages.installed")}</span>
						{installation && packageDefinition.parameters.map(parameter => <div className="split-line package-card__configuration" key={parameter.id}><span>{parameter.label}</span><strong>{installation.configuration[parameter.id]}</strong></div>)}
						<div className="task-actions">
							<button type="button" className="game-button game-button--secondary" onClick={() => setConfirmingPackage(packageDefinition)}>{t("packages.uninstall")}</button>
						</div></>
					: <button type="button" className="game-button" onClick={() => packageDefinition.parameters.length ? setConfiguringPackage(packageDefinition) : installPackage(packageDefinition.id)}>
						{packageDefinition.parameters.length ? t("packages.configure") : t("packages.install")}
					</button>}
			</article>;
		})}</div>
		{configuringPackage && <PackageConfigurationForm packageDefinition={configuringPackage} onCancel={() => setConfiguringPackage(null)} onInstall={async values => {
			const result = await installPackage(configuringPackage.id, values);
			if (result.installation) setConfiguringPackage(null);
			return result;
		}} />}
		{confirmingPackage && <ConfirmDialog
			title={t("packages.uninstallConfirm", {name: confirmingPackage.name})}
			message={t("packages.uninstallHint")}
			warning={t("packages.uninstallWarning")}
			confirmLabel={t("packages.uninstallAction")}
			destructive
			busy={busy}
			onConfirm={() => uninstall(confirmingPackage)}
			onCancel={() => setConfirmingPackage(null)}
		/>}
	</section>;
}

export default PackagesTabComponent;
