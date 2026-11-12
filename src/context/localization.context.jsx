import React, { useCallback, useEffect, useMemo, useState } from "react";
import { tlomApi } from "../api/tlom-api.client";
import { MESSAGES, SUPPORTED_LOCALES, interpolate, translate } from "../i18n/messages";
import { readLocalePreference, resolveLocale, writeLocalePreference } from "../domain/locale.service";

export const LocalizationContext = React.createContext({
	labels: MESSAGES.en,
	locale: "en",
	preference: "auto",
	availableLocales: SUPPORTED_LOCALES,
	setPreference: () => {},
	t: (key, values) => translate("en", key, values)
});

function LocalizationProvider({children}) {
	const [preference, setPreferenceState] = useState(() => readLocalePreference(safeStorage()));
	const [serverLabels, setServerLabels] = useState({});
	const locale = resolveLocale(preference);

	useEffect(() => {
		let active = true;
		setServerLabels({});
		tlomApi.localization(locale)
			.then(resource => { if (active) setServerLabels(resource?.labels ?? {}); })
			.catch(() => { if (active) setServerLabels({}); });
		return () => { active = false; };
	}, [locale]);

	const setPreference = useCallback(next => {
		setPreferenceState(next);
		writeLocalePreference(safeStorage(), next);
	}, []);

	const labels = useMemo(() => ({...(MESSAGES[locale] ?? MESSAGES.en), ...serverLabels}), [locale, serverLabels]);
	const t = useCallback((key, values = {}) => interpolate(labels[key] ?? translate(locale, key), values), [labels, locale]);
	const value = useMemo(() => ({labels, locale, preference, availableLocales: SUPPORTED_LOCALES, setPreference, t}), [labels, locale, preference, setPreference, t]);

	return <LocalizationContext.Provider value={value}>{children}</LocalizationContext.Provider>;
}

function safeStorage() {
	try {
		return window.localStorage;
	} catch (error) {
		return null;
	}
}

export default LocalizationProvider;
