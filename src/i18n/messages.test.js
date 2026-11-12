import { DEFAULT_LOCALE, MESSAGES, SUPPORTED_LOCALES, browserLanguages, detectLocale, interpolate, normalizeLocale, translate } from "../i18n/messages";

describe("i18n catalogs", () => {
	it("keeps the same keys in every locale", () => {
		const reference = Object.keys(MESSAGES[DEFAULT_LOCALE]).sort();
		SUPPORTED_LOCALES.forEach(locale => {
			expect(Object.keys(MESSAGES[locale]).sort()).toEqual(reference);
		});
	});

	it("normalizes browser locales to a supported base language", () => {
		expect(normalizeLocale("it-IT")).toBe("it");
		expect(normalizeLocale("EN_us")).toBe("en");
		expect(normalizeLocale("fr-FR")).toBeNull();
		expect(normalizeLocale(undefined)).toBeNull();
	});

	it("detects the first supported browser language and falls back to the default", () => {
		expect(detectLocale(["fr-FR", "it-CH"])).toBe("it");
		expect(detectLocale("en-GB")).toBe("en");
		expect(detectLocale(["de-DE"])).toBe(DEFAULT_LOCALE);
		expect(detectLocale([])).toBe(DEFAULT_LOCALE);
	});

	it("translates with interpolation and degrades to the key", () => {
		expect(translate("it", "player.xp")).toBe("Esperienza");
		expect(translate("en", "player.xpValue", {amount: 12})).toBe("12 XP");
		expect(translate("en", "missing.key")).toBe("missing.key");
		expect(translate("en", "reward.xp", {amount: 5})).toBe("5 XP");
	});

	it("leaves unknown placeholders untouched", () => {
		expect(interpolate("{amount} and {other}", {amount: 3})).toBe("3 and {other}");
	});

	it("reads browser languages safely", () => {
		expect(Array.isArray(browserLanguages())).toBe(true);
	});
});
