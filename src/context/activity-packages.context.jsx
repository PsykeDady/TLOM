import React, { useCallback, useEffect, useMemo, useState } from "react";
import { tlomApi } from "../api/tlom-api.client";

export const ActivityPackagesContext = React.createContext({
	catalog: [],
	installations: [],
	content: {currencies: [], campaigns: [], missions: [], goals: [], stores: [], storeItems: []},
	occurrences: [],
	installPackage: () => ({errors: []}),
	uninstallPackage: () => ({errors: []}),
	isInstalled: () => false
});

function ActivityPackagesProvider(props) {
	const [catalog, setCatalog] = useState([]);
	const [installations, setInstallations] = useState([]);
	const [content, setContent] = useState({currencies: [], campaigns: [], missions: [], goals: [], stores: [], storeItems: []});
	const [occurrences, setOccurrences] = useState([]);
	const applyJourney = journey => {
		setInstallations(journey.installations);
		setContent(current => ({...current, currencies: journey.currencies, campaigns: journey.campaigns, missions: journey.missions, goals: journey.goals}));
		setOccurrences(journey.occurrences);
	};
	const applyStores = storeCatalog => {
		setContent(current => ({...current, stores: storeCatalog.stores, storeItems: storeCatalog.storeItems}));
	};
	const refresh = useCallback(async () => {
		const [journey, storeCatalog] = await Promise.all([tlomApi.journey(), tlomApi.stores()]);
		applyJourney(journey);
		applyStores(storeCatalog);
	}, []);
	useEffect(() => {
		tlomApi.packages().then(setCatalog).catch(() => {});
		tlomApi.journey().then(applyJourney).catch(() => {});
		tlomApi.stores().then(applyStores).catch(() => {});
	}, []);
	const value = useMemo(() => {
		const isInstalled = packageDefinition => installations.some(installation => installation.packageId === packageDefinition.id && installation.packageVersion === packageDefinition.version);
		const installPackage = async (packageId, values = {}) => {
			try {
				const installation = await tlomApi.installPackage(packageId, values);
				await refresh();
				return {installation, errors: []};
			} catch (error) { return {installation: null, errors: [error.message]}; }
		};
		const uninstallPackage = async packageId => {
			try {
				await tlomApi.uninstallPackage(packageId);
				await refresh();
				return {errors: []};
			} catch (error) { return {errors: [error.message]}; }
		};
		return {catalog, installations, content, occurrences, installPackage, uninstallPackage, isInstalled};
	}, [catalog, installations, content, occurrences, refresh]);

	return <ActivityPackagesContext.Provider value={value}>{props.children}</ActivityPackagesContext.Provider>;
}

export default ActivityPackagesProvider;
