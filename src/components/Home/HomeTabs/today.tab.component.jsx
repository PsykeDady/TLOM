import { useContext } from "react";
import { GoalsContext } from "../../../context/goals.context";
import { LocalizationContext } from "../../../context/localization.context";
import { getGoalOccurrenceItems } from "../../../domain/goal.service";
import GoalConstants from "../../../constants/goal.const";
import { GoalOccurrenceStatus } from "../../../models/goal-occurrence.model";
import { RewardBadges, StatusBadge } from "../../GameShell/game-ui.component";

function TodayTabComponent ({onNavigate}) {
	const goalsContext = useContext(GoalsContext);
	const {t} = useContext(LocalizationContext);
	const occurrences = getGoalOccurrenceItems(goalsContext.goals, goalsContext.occurrences).sort((left, right) => Number(left.occurrence.status !== GoalOccurrenceStatus.PENDING) - Number(right.occurrence.status !== GoalOccurrenceStatus.PENDING));

	return <section className="game-page">
		<p className="section-eyebrow">{t("today.eyebrow")}</p>
		<h2 className="game-page__heading">{t("today.title")}</h2>
		<p className="game-page__intro">{t("today.intro")}</p>
		{goalsContext.lastCompletion &&
			<output className="notice"><div className="split-line"><strong>{t("today.completed", {name: goalsContext.lastCompletion.goalName})}</strong><button type="button" className="game-button game-button--secondary" onClick={goalsContext.dismissCompletion} aria-label={t("common.close")}>{t("common.close")}</button></div><RewardBadges rewards={goalsContext.lastCompletion.rewards} currencies={goalsContext.currencies} /></output>
		}
		{occurrences.length === 0 ? <div className="game-card empty-state">{t("today.empty")}</div> : <div className="card-grid">{occurrences.map(({goal, occurrence}) => {
			const resolved = occurrence.status !== GoalOccurrenceStatus.PENDING;
			return <article className="game-card" key={occurrence.id}>
				<div className="split-line"><span className="type-badge">{goal.goalType === GoalConstants.ROUTINES ? t("goal.type.routine") : t("goal.type.oneshot")}</span><StatusBadge occurrence={occurrence} /></div>
				<h3>{goal.name}</h3>
				{goal.description && <p className="muted">{goal.description}</p>}
				<RewardBadges rewards={goal.rewards} currencies={goalsContext.currencies} />
				{!resolved && <div className="task-actions">
					<button type="button" className="game-button" onClick={() => goalsContext.completeGoalOccurrence(occurrence.id)}>{t("common.complete")}</button>
					<button type="button" className="game-button game-button--secondary" onClick={() => goalsContext.skipGoalOccurrence(occurrence.id)}>{t("common.skip")}</button>
					<button type="button" className="game-button game-button--secondary" onClick={() => goalsContext.postponeGoalOccurrence(occurrence.id)}>{t("common.remind")}</button>
				</div>}
			</article>;
		})}</div>}
		<div className="action-row">
			<button type="button" className="game-button game-button--secondary" onClick={() => onNavigate(GoalConstants.ROUTINES)}>{t("today.allRoutines")}</button>
			<button type="button" className="game-button game-button--secondary" onClick={() => onNavigate(GoalConstants.ONESHOTS)}>{t("today.allOneshots")}</button>
		</div>
	</section>;
}

export default TodayTabComponent;
