import { useContext, useEffect } from "react";
import { GoalsContext } from "../../context/goals.context";
import { LocalizationContext } from "../../context/localization.context";
import { splitWalletBalances } from "../../domain/wallet.service";

export default function WalletModal({open, onClose}) {
	const {t, locale} = useContext(LocalizationContext);
	const goalsContext = useContext(GoalsContext);
	const {coins} = splitWalletBalances(goalsContext.walletBalances);
	const itemsById = new Map(goalsContext.storeItems.map(item => [item.id, item]));
	const currenciesById = new Map(goalsContext.currencies.map(currency => [currency.id, currency]));

	useEffect(() => {
		if (!open) return undefined;
		const onKeyDown = event => { if (event.key === "Escape") onClose(); };
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [open, onClose]);

	if (!open) return null;

	return <div className="modal-layer" role="presentation">
		<div className="game-modal-backdrop" onClick={onClose} aria-hidden="true" />
		<section className="wallet-modal" role="dialog" aria-modal="true" aria-label={t("wallet.title")}>
			<header className="wallet-modal__header">
				<h2>{t("wallet.title")}</h2>
				<button type="button" className="icon-button" onClick={onClose} aria-label={t("common.close")}>✕</button>
			</header>
			<h3 className="wallet-modal__subheading">{t("wallet.coins")}</h3>
			{coins.length === 0 || coins.every(item => item.balance === 0)
				? <p className="muted">{t("wallet.empty")}</p>
				: coins.map(({currency, balance}) => <div className="wallet-line" key={currency.id}>
					<span className="wallet-line__symbol" aria-hidden="true">{currency.symbol}</span>
					<span className="wallet-line__name">{currency.name}</span>
					<strong className="wallet-line__value">{balance} {currency.symbol}</strong>
				</div>)}
			<p className="wallet-modal__note">{t("wallet.xpNote")}</p>
			<h3 className="wallet-modal__subheading">{t("wallet.history")}</h3>
			{goalsContext.purchases.length === 0
				? <p className="muted">{t("wallet.historyEmpty")}</p>
				: goalsContext.purchases.map(purchase => <div className="wallet-line" key={purchase.id}>
					<span className="wallet-line__name">{itemsById.get(purchase.storeItemId)?.name ?? purchase.storeItemId}</span>
					<span className="muted">{new Intl.DateTimeFormat(locale, {dateStyle: "medium"}).format(new Date(purchase.purchasedAt ?? Date.now()))}</span>
					<strong className="wallet-line__value">{purchase.price.amount} {currenciesById.get(purchase.price.currencyId)?.symbol ?? purchase.price.currencyId}</strong>
				</div>)}
		</section>
	</div>;
}
