import { DEFAULT_LOCALE, SUPPORTED_LOCALES, localeOptions, readLocalePreference, resolveLocale, writeLocalePreference } from "./locale.service";

function memoryStorage(initial = {}) {
	const data = {...initial};
	return {
		getItem: key => (key in data ? data[key] : null),
		setItem: (key, value) => { data[key] = String(value); },
		snapshot: () => ({...data})
	};
}

describe("locale preference", () => {
	it("defaults to automatic when nothing is stored", () => {
		expect(readLocalePreference(memoryStorage())).toBe("auto");
	});

	it("keeps an explicit supported locale and drops unsupported ones", () => {
		expect(readLocalePreference(memoryStorage({"tlom.locale": "it"}))).toBe("it");
		expect(readLocalePreference(memoryStorage({"tlom.locale": "it-IT"}))).toBe("it");
		expect(readLocalePreference(memoryStorage({"tlom.locale": "fr"}))).toBe("auto");
	});

	it("persists the preference and tolerates broken storage", () => {
		const storage = memoryStorage();
		writeLocalePreference(storage, "it");
		expect(storage.snapshot()["tlom.locale"]).toBe("it");
		expect(readLocalePreference(storage)).toBe("it");
		expect(readLocalePreference(null)).toBe("auto");
		expect(() => writeLocalePreference(null, "en")).not.toThrow();
		expect(readLocalePreference({getItem() { throw new Error("blocked"); }})).toBe("auto");
	});

	it("resolves an explicit preference before the browser language", () => {
		expect(resolveLocale("it", ["en-US"])).toBe("it");
		expect(resolveLocale("auto", ["it-CH"])).toBe("it");
		expect(resolveLocale("auto", ["fr-FR"])).toBe(DEFAULT_LOCALE);
	});

	it("offers automatic plus every supported locale", () => {
		expect(localeOptions().map(option => option.value)).toEqual(["auto", ...SUPPORTED_LOCALES]);
	});
});
