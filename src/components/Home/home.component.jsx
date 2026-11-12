import { useState } from "react";
import TabsConstants from "../../constants/tabs.const"
import SelectedTabComponent from "./HomeTabs/selected.tab.component";
import GameShell from "../GameShell/game-shell.component";
import GoalsProvider from "../../context/goals.context";
import CampaignsProvider from "../../context/campaigns.context";
import MissionsProvider from "../../context/missions.context";
import PlayerProvider from "../../context/users.context";
import ActivityPackagesProvider from "../../context/activity-packages.context";
import LocalizationProvider from "../../context/localization.context";


const sections = [
	{name:TabsConstants.TODAY, labelKey:"nav.today", symbol:"✦"},
	{name:TabsConstants.CHALLENGES, labelKey:"nav.runs", symbol:"🔥"},
	{name:TabsConstants.MISSIONS, labelKey:"nav.missions", symbol:"◈"},
	{name:TabsConstants.CAMPAIGNS, labelKey:"nav.campaigns", symbol:"⚑"},
	{name:TabsConstants.STORE, labelKey:"nav.store", symbol:"◇"},
	{name:TabsConstants.PACKAGES, labelKey:"nav.packages", symbol:"▤"},
	{name:TabsConstants.PARTY, labelKey:"nav.party", symbol:"❖"},
	{name:TabsConstants.MANUAL, labelKey:"nav.manual", symbol:"?"},
	{name:TabsConstants.SETTINGS, labelKey:"nav.settings", symbol:"●", hidden:true},
]


function HomeComponent () {

	let [selected,setSelected] = useState(TabsConstants.TODAY)

	let selectedTab = <SelectedTabComponent selected={selected} onNavigate={setSelected} />;

	return <LocalizationProvider><PlayerProvider><ActivityPackagesProvider><GoalsProvider>
		<MissionsProvider>
		<CampaignsProvider>
		<GameShell sections={sections} selected={selected} onSelect={setSelected} onOpenSettings={() => setSelected(TabsConstants.SETTINGS)}>{selectedTab}</GameShell>
		</CampaignsProvider>
		</MissionsProvider>
	</GoalsProvider></ActivityPackagesProvider></PlayerProvider></LocalizationProvider>
}
export default HomeComponent;
