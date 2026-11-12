import { useContext } from "react";
import { GoalsContext } from "../../../../context/goals.context";
import { LocalizationContext } from "../../../../context/localization.context";
import { GoalOccurrenceStatus } from "../../../../models/goal-occurrence.model";
import { formatDateTime } from "../../../../domain/datetime.service";
import { RewardBadges, StatusBadge } from "../../../GameShell/game-ui.component";

const ShowTaskComponent = ({tasks = [], emptyLabel}) => {
	const goalsContext = useContext(GoalsContext);
	const {t, locale} = useContext(LocalizationContext);

	if (tasks.length === 0) return <div className="game-card empty-state">{emptyLabel ?? t("common.empty")}</div>;

	return <div className="task-list">
		{tasks.map(({goal, occurrence}) => {
			const resolved = occurrence.status !== GoalOccurrenceStatus.PENDING;
			const when = formatDateTime(occurrence.occursAt, locale);
			return <article className="game-card task-card" key={occurrence.id}>
				<div className="split-line">
					<h3>{goal.name}</h3>
					<StatusBadge occurrence={occurrence} />
				</div>
				{goal.description && <p className="muted">{goal.description}</p>}
				<p className="task-card__when">{t("task.when")}: <strong>{when ?? t("common.notScheduled")}</strong></p>
				<RewardBadges rewards={goal.rewards} currencies={goalsContext.currencies} />
				{!resolved && <div className="task-actions">
					<button type="button" className="game-button" onClick={() => goalsContext.completeGoalOccurrence(occurrence.id)}>✓ {t("common.complete")}</button>
					<button type="button" className="game-button game-button--secondary" onClick={() => goalsContext.skipGoalOccurrence(occurrence.id)}>{t("common.skip")}</button>
					<button type="button" className="game-button game-button--secondary" onClick={() => goalsContext.postponeGoalOccurrence(occurrence.id)}>{t("common.remind")}</button>
				</div>}
			</article>;
		})}
	</div>;
};
export default ShowTaskComponent;
