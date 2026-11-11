import React, { useEffect, useMemo, useState } from "react";
import { tlomApi } from "../api/tlom-api.client";

export const LocalizationContext = React.createContext({labels: {}});

function LocalizationProvider({children}) {
	const [labels, setLabels] = useState({});
	useEffect(() => { tlomApi.localization("it").then(resource => setLabels(resource.labels)).catch(() => {}); }, []);
	const value = useMemo(() => ({labels}), [labels]);
	return <LocalizationContext.Provider value={value}>{children}</LocalizationContext.Provider>;
}

export default LocalizationProvider;