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


const tabs = [ 
	{name:TabsConstants.TODAY, label:"Today", symbol:"✦"},
	{name:TabsConstants.CHALLENGES, label:"Runs", symbol:"🔥"},
	{name:TabsConstants.MISSIONS, label:"Missions", symbol:"◈"},
	{name:TabsConstants.CAMPAIGNS, label:"Campaigns", symbol:"⚑"},
	{name:TabsConstants.STORE, label:"Store", symbol:"◇"},
	{name:TabsConstants.PARTY, label:"Party", symbol:"❖"},
	{name:TabsConstants.USER, label:"Player", symbol:"●"},
]


function HomeComponent () {

	let [selected,setSelected] = useState(TabsConstants.TODAY)

	let selectedTab = <SelectedTabComponent selected={selected} onNavigate={setSelected} />;

	return <LocalizationProvider><PlayerProvider><ActivityPackagesProvider><GoalsProvider>
		<MissionsProvider>
		<CampaignsProvider>
		<GameShell tabs={tabs} selected={tabs.findIndex(tab => tab.name === selected)} onSelect={index => setSelected(tabs[index].name)}>{selectedTab}</GameShell>
		</CampaignsProvider>
		</MissionsProvider>
	</GoalsProvider></ActivityPackagesProvider></PlayerProvider></LocalizationProvider>
}
export default HomeComponent; 