import { useContext } from "react";
import { GoalsContext } from "../../../context/goals.context";
import { LocalizationContext } from "../../../context/localization.context";
import { getStoreItems } from "../../../domain/store.service";

function StoreTabComponent() {
	const goalsContext = useContext(GoalsContext);
	const {t} = useContext(LocalizationContext);
	const currenciesById = new Map(goalsContext.currencies.map(currency => [currency.id, currency]));
	const itemsById = new Map(goalsContext.storeItems.map(item => [item.id, item]));
	let purchaseFeedback = null;
	if (goalsContext.lastPurchase?.error === "INSUFFICIENT_FUNDS") {
		purchaseFeedback = t("store.insufficient");
	} else if (goalsContext.lastPurchase?.error) {
		purchaseFeedback = t("store.unavailable");
	} else if (goalsContext.lastPurchase?.purchase) {
		purchaseFeedback = t("store.purchased", {name: itemsById.get(goalsContext.lastPurchase.purchase.storeItemId)?.name ?? t("store.item")});
	}

	return <section className="game-page">
		<p className="section-eyebrow">{t("store.eyebrow")}</p>
		<h2 className="game-page__heading">{t("store.title")}</h2>
		<p className="game-page__intro">{t("store.intro")}</p>
		{goalsContext.lastPurchase &&
			<output className={`notice ${goalsContext.lastPurchase.error ? "notice--warning" : ""}`}>
				{purchaseFeedback}
			</output>
		}
		{goalsContext.stores.length === 0 && <div className="game-card empty-state">{t("store.empty")}</div>}
		{goalsContext.stores.map(store =>
			<section className="store-section" key={store.id}>
				<h3>{store.name}</h3>
				<div className="card-grid">{getStoreItems(store, goalsContext.storeItems).map(item => {
					const currency = currenciesById.get(item.price.currencyId);
					const balance = goalsContext.walletBalances.find(itemBalance => itemBalance.currency.id === item.price.currencyId)?.balance ?? 0;
					const canAfford = balance >= item.price.amount;
					return <article key={item.id} className="game-card game-card--elevated store-item">
						<div className="art-slot" aria-hidden="true">◇</div>
						<div className="store-item__content">
							<div className="split-line"><h4>{item.name}</h4><span className={`status-badge ${canAfford ? "status-badge--completed" : "status-badge--skipped"}`}>{canAfford ? t("store.available") : t("store.needMore")}</span></div>
							<p className="muted">{item.description}</p>
							<p className="reward-badge">{item.price.amount} {currency?.symbol ?? item.price.currencyId}</p>
							<button type="button" className="game-button" onClick={() => goalsContext.purchaseStoreItem(store.id, item.id)} aria-label={t("store.buyAria", {name: item.name, amount: item.price.amount, symbol: currency?.symbol ?? item.price.currencyId})}>{t("store.buy")}</button>
						</div>
					</article>;
				})}</div>
			</section>
		)}
	</section>;
}

export default StoreTabComponent;
