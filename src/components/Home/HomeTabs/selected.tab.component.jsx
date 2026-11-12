import TabsConstants from "../../../constants/tabs.const";
import RoutinesTabComponent from "./routines.tab.component";
import CampaignsTabComponent from "./campaigns.tab.component";
import MissionsTabComponent from "./missions.tab.component";
import OneshotsTabComponent from "./oneshots.tab.component";
import SettingsTabComponent from "./settings.tab.component";
import TodayTabComponent from "./today.tab.component";
import StoreTabComponent from "./store.tab.component";
import PackagesTabComponent from "./packages.tab.component";
import ManualTabComponent from "./manual.tab.component";
import PartiesTabComponent from "./parties.tab.component";
import ChallengesTabComponent from "./challenges.tab.component";


function SelectedTabComponent (props) {

	let selectedTab;

	switch (props.selected){
		case TabsConstants.TODAY: selectedTab = <TodayTabComponent onNavigate={props.onNavigate}></TodayTabComponent>; break;
		case TabsConstants.CHALLENGES: selectedTab = <ChallengesTabComponent></ChallengesTabComponent>; break;
		case TabsConstants.ROUTINES: selectedTab = <RoutinesTabComponent></RoutinesTabComponent>; break;
		case TabsConstants.CAMPAIGNS: selectedTab = <CampaignsTabComponent></CampaignsTabComponent>; break;
		case TabsConstants.MISSIONS: selectedTab = <MissionsTabComponent></MissionsTabComponent>; break;
		case TabsConstants.ONESHOTS: selectedTab = <OneshotsTabComponent></OneshotsTabComponent>; break;
		case TabsConstants.STORE: selectedTab = <StoreTabComponent></StoreTabComponent>; break;
		case TabsConstants.PACKAGES: selectedTab = <PackagesTabComponent></PackagesTabComponent>; break;
		case TabsConstants.PARTY: selectedTab = <PartiesTabComponent></PartiesTabComponent>; break;
		case TabsConstants.MANUAL: selectedTab = <ManualTabComponent></ManualTabComponent>; break;
		default : selectedTab = <SettingsTabComponent></SettingsTabComponent> ;
	}

	return selectedTab;

} export default SelectedTabComponent;
