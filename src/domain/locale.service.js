import { DEFAULT_LOCALE, SUPPORTED_LOCALES, browserLanguages, detectLocale, normalizeLocale, translate } from "../i18n/messages";

const STORAGE_KEY = "tlom.locale";

export function readLocalePreference(storage) {
	try {
		const value = storage?.getItem?.(STORAGE_KEY);
		if (!value || value === "auto") return "auto";
		return normalizeLocale(value) ? normalizeLocale(value) : "auto";
	} catch (error) {
		return "auto";
	}
}

export function writeLocalePreference(storage, preference) {
	try {
		storage?.setItem?.(STORAGE_KEY, preference || "auto");
	} catch (error) {
		/* storage can be unavailable: the preference simply does not persist */
	}
}

export function resolveLocale(preference, languages = browserLanguages()) {
	const normalized = preference === "auto" ? null : normalizeLocale(preference);
	return normalized ?? detectLocale(languages);
}

export function localeOptions() {
	return [{value: "auto"}, ...SUPPORTED_LOCALES.map(value => ({value}))];
}

export { DEFAULT_LOCALE, SUPPORTED_LOCALES, translate };
