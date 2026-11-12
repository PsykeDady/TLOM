import { useContext } from "react";
import { RewardType } from "../../models/reward.model";
import { GoalOccurrenceStatus } from "../../models/goal-occurrence.model";
import { LocalizationContext } from "../../context/localization.context";

export function RewardBadges({rewards, currencies}) {
	const {t} = useContext(LocalizationContext);
	const currenciesById = new Map((currencies ?? []).map(currency => [currency.id, currency]));
	const visibleRewards = (rewards ?? []).filter(reward => reward.type === RewardType.EXPERIENCE || reward.type === RewardType.CURRENCY);
	if (visibleRewards.length === 0) return null;
	return <div className="reward-list" aria-label={t("reward.label")}>{visibleRewards.map(reward => {
		if (reward.type === RewardType.EXPERIENCE) {
			return <span className="reward-badge reward-badge--xp" key={reward.id}>{t("reward.xp", {amount: reward.amount})}</span>;
		}
		const currency = currenciesById.get(reward.currencyId);
		return <span className="reward-badge" key={reward.id}>{t("reward.currency", {amount: reward.amount, symbol: currency?.symbol ?? reward.currencyId})}</span>;
	})}</div>;
}

export function StatusBadge({occurrence}) {
	const {t} = useContext(LocalizationContext);
	if (occurrence.status === GoalOccurrenceStatus.COMPLETED) return <span className="status-badge status-badge--completed">{t("status.completed")}</span>;
	if (occurrence.status === GoalOccurrenceStatus.SKIPPED) return <span className="status-badge status-badge--skipped">{t("status.skipped")}</span>;
	if (occurrence.remindAt) return <span className="status-badge status-badge--reminder">{t("status.reminder")}</span>;
	return <span className="status-badge status-badge--pending">{t("status.pending")}</span>;
}

export function ProgressDisplay({progress, label}) {
	const {t} = useContext(LocalizationContext);
	return <div><progress className="progress-track" aria-label={label} value={progress.current} max={progress.target || 1}>{progress.percentage}%</progress><div className="progress-label"><span>{t("progress.value", {current: progress.current, target: progress.target})}</span><span>{progress.percentage}%</span></div></div>;
}
