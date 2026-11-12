import { useContext, useState } from "react";
import { GoalsContext } from "../../../context/goals.context";
import GoalConstants from "../../../constants/goal.const";
import { LocalizationContext } from "../../../context/localization.context";
import AddTaskComponent from "../../misc/addtask.component";
import ShowTaskComponent from "./ShowTask/showtask.component";
import { getGoalOccurrenceItems } from "../../../domain/goal.service";


function RoutinesTabComponent () {
	const goalsContext = useContext(GoalsContext);
	const {t} = useContext(LocalizationContext);
	let [addModal,flagAddModal]=useState(false);

	return addModal ? <AddTaskComponent
		onBackdropClick={()=>flagAddModal(false)}
		title={t("routines.addTitle")}
		onAddClick={goalsContext.addRoutine}
		routines
	></AddTaskComponent> : <section className="game-page">
		<p className="section-eyebrow">{t("routines.eyebrow")}</p>
		<h2 className="game-page__heading">{t("routines.title")}</h2>
		<p className="game-page__intro">{t("routines.intro")}</p>
		<ShowTaskComponent
			tasks={getGoalOccurrenceItems(goalsContext.goals, goalsContext.occurrences, GoalConstants.ROUTINES)}
			emptyLabel={t("routines.empty")}
		/>
		<div className="action-row action-row--single">
			<button type="button" className="game-button" onClick={()=>flagAddModal(true)}>+ {t("routines.add")}</button>
		</div>
	</section>;
} export default RoutinesTabComponent
