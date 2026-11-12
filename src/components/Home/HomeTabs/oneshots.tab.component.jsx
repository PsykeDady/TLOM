import { useContext, useState } from "react";
import GoalConstants from "../../../constants/goal.const";
import { GoalsContext } from "../../../context/goals.context";
import { LocalizationContext } from "../../../context/localization.context";
import AddTaskComponent from "../../misc/addtask.component";
import ShowTaskComponent from "./ShowTask/showtask.component";
import { getGoalOccurrenceItems } from "../../../domain/goal.service";

function OneshotsTabComponent (){

	const goalsContext = useContext(GoalsContext);
	const {t} = useContext(LocalizationContext);
	let [addModal,flagAddModal]=useState(false);

	return addModal ? <AddTaskComponent
		onBackdropClick={()=>flagAddModal(false)}
		title={t("oneshots.addTitle")}
		onAddClick={goalsContext.addOneshot}
		scheduled
	></AddTaskComponent> : <section className="game-page">
		<p className="section-eyebrow">{t("oneshots.eyebrow")}</p>
		<h2 className="game-page__heading">{t("oneshots.title")}</h2>
		<p className="game-page__intro">{t("oneshots.intro")}</p>
		<ShowTaskComponent
			tasks={getGoalOccurrenceItems(goalsContext.goals, goalsContext.occurrences, GoalConstants.ONESHOTS)}
			emptyLabel={t("oneshots.empty")}
		/>
		<div className="action-row action-row--single">
			<button type="button" className="game-button" onClick={()=>flagAddModal(true)}>+ {t("oneshots.add")}</button>
		</div>
	</section>;
} export default OneshotsTabComponent
