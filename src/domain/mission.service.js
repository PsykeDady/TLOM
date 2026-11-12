import GoalConstants from "../constants/goal.const";
import { GoalOccurrenceStatus } from "../models/goal-occurrence.model";
import { MissionProgressStrategy } from "../models/mission.model";
import { RewardType } from "../models/reward.model";

function getBoundedProgress(current, target) {
	const safeTarget = Number.isFinite(target) && target > 0 ? target : 0;
	const safeCurrent = Number.isFinite(current) && current > 0 ? current : 0;
	const boundedCurrent = safeTarget === 0 ? 0 : Math.min(safeCurrent, safeTarget);
	const ratio = safeTarget === 0 ? 0 : boundedCurrent / safeTarget;

	return {
		current: boundedCurrent,
		target: safeTarget,
		ratio,
		percentage: Math.round(ratio * 100),
		completed: safeTarget > 0 && boundedCurrent === safeTarget
	};
}

function getActivityCompletionProgress(mission, goals, occurrences) {
	const associatedGoalIds = new Set(mission.goalIds);
	const activityGoals = goals.filter(goal =>
		associatedGoalIds.has(goal.id) && goal.goalType === GoalConstants.ONESHOTS
	);
	const completedGoalIds = new Set(
		occurrences
			.filter(occurrence => occurrence.status === GoalOccurrenceStatus.COMPLETED)
			.map(occurrence => occurrence.goalId)
	);
	const completedActivities = activityGoals.filter(goal => completedGoalIds.has(goal.id)).length;

	return getBoundedProgress(completedActivities, activityGoals.length);
}

export function getMissionSupportingGoals(mission, goals) {
	const goalsById = new Map(goals.map(goal => [goal.id, goal]));

	return mission.goalIds
		.map(goalId => goalsById.get(goalId))
		.filter(Boolean);
}

export function getMissionProgress(mission, goals, occurrences) {
	if (mission.progressStrategy === MissionProgressStrategy.ACTIVITY_COMPLETION) {
		return getActivityCompletionProgress(mission, goals, occurrences);
	}

	return getBoundedProgress(mission.progress?.current, mission.progress?.target);
}
/** Aggregated payout of a mission: experience plus every currency its supporting goals pay. */
export function getMissionRewards(mission, goals) {
	const supportingGoals = getMissionSupportingGoals(mission, goals);
	let experience = 0;
	const currencies = new Map();
	for (const goal of supportingGoals) {
		for (const reward of goal.rewards ?? []) {
			const amount = Number(reward.amount) || 0;
			if (amount <= 0) continue;
			if (reward.type === RewardType.EXPERIENCE) experience += amount;
			else if (reward.type === RewardType.CURRENCY && reward.currencyId) currencies.set(reward.currencyId, (currencies.get(reward.currencyId) ?? 0) + amount);
		}
	}
	return {
		experience,
		currencies: Array.from(currencies, ([currencyId, amount]) => ({currencyId, amount}))
	};
}

/** Mission rewards shaped as regular reward badges (stable synthetic ids). */
export function getMissionRewardBadges(mission, goals) {
	const summary = getMissionRewards(mission, goals);
	const badges = summary.currencies.map(item => ({id: `mission-${mission.id}-${item.currencyId}`, type: RewardType.CURRENCY, currencyId: item.currencyId, amount: item.amount}));
	if (summary.experience > 0) badges.unshift({id: `mission-${mission.id}-xp`, type: RewardType.EXPERIENCE, amount: summary.experience});
	return badges;
}
