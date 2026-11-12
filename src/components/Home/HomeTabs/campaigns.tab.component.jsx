import { useContext } from "react";
import { CampaignsContext } from "../../../context/campaigns.context";
import { GoalsContext } from "../../../context/goals.context";
import { MissionsContext } from "../../../context/missions.context";
import { LocalizationContext } from "../../../context/localization.context";
import { getCampaignMissions } from "../../../domain/campaign.service";
import { getMissionProgress, getMissionRewardBadges } from "../../../domain/mission.service";
import { ProgressDisplay, RewardBadges } from "../../GameShell/game-ui.component";

function CampaignsTabComponent () {
	const {campaigns} = useContext(CampaignsContext);
	const {missions} = useContext(MissionsContext);
	const {goals, occurrences, currencies} = useContext(GoalsContext);
	const {t} = useContext(LocalizationContext);

	return <section className="game-page">
		<p className="section-eyebrow">{t("campaigns.eyebrow")}</p>
		<h2 className="game-page__heading">{t("campaigns.title")}</h2>
		<p className="game-page__intro">{t("campaigns.intro")}</p>
		{campaigns.length === 0 && <div className="game-card empty-state">{t("campaigns.empty")}</div>}
		<div className="card-grid">{campaigns.map(campaign => {
			const campaignMissions = getCampaignMissions(campaign, missions);

			return <article key={campaign.id} className="game-card">
				<div className="split-line"><h3>{campaign.name}</h3><span className="type-badge">{t("campaigns.personal")}</span></div>
				<p className="muted">{campaign.description}</p>
				<p className="section-eyebrow">{t("campaigns.missions", {count: campaignMissions.length})}</p>
				{campaignMissions.map(mission => {
					const progress = getMissionProgress(mission, goals, occurrences);
					return <div className="campaign-mission" key={mission.id}><strong>{mission.name}</strong><ProgressDisplay progress={progress} label={`${mission.name} progress`} /><RewardBadges rewards={getMissionRewardBadges(mission, goals)} currencies={currencies} /></div>;
				})}
			</article>;
		})}</div>
	</section>;
}

export default CampaignsTabComponent;
