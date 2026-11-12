import { useContext } from "react";
import { GoalsContext } from "../../../context/goals.context";
import { MissionsContext } from "../../../context/missions.context";
import { LocalizationContext } from "../../../context/localization.context";
import { MissionProgressStrategy } from "../../../models/mission.model";
import { getMissionProgress, getMissionRewardBadges, getMissionSupportingGoals } from "../../../domain/mission.service";
import { ProgressDisplay, RewardBadges } from "../../GameShell/game-ui.component";

function MissionsTabComponent () {
	const {missions} = useContext(MissionsContext);
	const {goals, occurrences, currencies} = useContext(GoalsContext);
	const {t} = useContext(LocalizationContext);

	return <section className="game-page">
		<p className="section-eyebrow">{t("missions.eyebrow")}</p>
		<h2 className="game-page__heading">{t("missions.title")}</h2>
		<p className="game-page__intro">{t("missions.intro")}</p>
		{missions.length === 0 && <div className="game-card empty-state">{t("missions.empty")}</div>}
		<div className="card-grid">{missions.map(mission => {
			const progress = getMissionProgress(mission, goals, occurrences);
			const supportingGoals = getMissionSupportingGoals(mission, goals);
			const strategyLabel = mission.progressStrategy === MissionProgressStrategy.ACTIVITY_COMPLETION ? t("missions.strategy.activity") : t("missions.strategy.manual");

			return <article key={mission.id} className="game-card">
				<div className="split-line"><h3>{mission.name}</h3><span className={`status-badge ${progress.completed ? "status-badge--completed" : "status-badge--pending"}`}>{progress.completed ? t("missions.completed") : t("missions.inProgress")}</span></div>
				{mission.description && <p className="muted">{mission.description}</p>}
				<p className="section-eyebrow">{strategyLabel}</p>
				<ProgressDisplay progress={progress} label={`${mission.name} progress`} />
				<RewardBadges rewards={getMissionRewardBadges(mission, goals)} currencies={currencies} />
				{supportingGoals.length > 0 && <p className="muted">{t("missions.supporting", {goals: supportingGoals.map(goal => goal.name).join(", ")})}</p>}
			</article>;
		})}</div>
	</section>;
}

export default MissionsTabComponent;
