import { countManualEntries, normalizeSearchText, searchManual } from "./manual.service";

const sections = [
	{
		id: "economy",
		title: {it: "Economia", en: "Economy"},
		entries: [
			{id: "economy.wallet", title: {it: "Portafoglio", en: "Wallet"}, body: {it: "Le monete vivono qui.", en: "Coins live here."}},
			{id: "economy.xp", title: {it: "Esperienza", en: "Experience"}, body: {it: "L'esperienza non è denaro.", en: "Experience is not money."}}
		]
	},
	{
		id: "runs",
		title: {it: "Sfide", en: "Runs"},
		entries: [
			{id: "runs.café", title: {it: "Caffè", en: "Café"}, body: {it: "Una pausa.", en: "A break."}}
		]
	}
];

describe("manual search", () => {
	it("normalizes case, accents and extra spaces", () => {
		expect(normalizeSearchText("  Café   BREAK ")).toBe("cafe break");
		expect(normalizeSearchText(null)).toBe("");
	});

	it("returns every section for an empty query", () => {
		expect(searchManual(sections, "", "en")).toBe(sections);
		expect(searchManual(sections, "   ", "it")).toBe(sections);
	});

	it("finds entries by title, body or section, ignoring accents", () => {
		expect(searchManual(sections, "cafe", "en")).toHaveLength(1);
		expect(searchManual(sections, "cafe", "en")[0].entries.map(entry => entry.id)).toEqual(["runs.café"]);
		expect(searchManual(sections, "wallet", "en")[0].entries.map(entry => entry.id)).toEqual(["economy.wallet"]);
		expect(searchManual(sections, "portafoglio", "it")[0].entries.map(entry => entry.id)).toEqual(["economy.wallet"]);
		expect(searchManual(sections, "sfide", "it")[0].id).toBe("runs");
	});

	it("requires every token to match and drops empty sections", () => {
		expect(searchManual(sections, "experience money", "en")[0].entries.map(entry => entry.id)).toEqual(["economy.xp"]);
		expect(searchManual(sections, "wallet money", "en")).toEqual([]);
	});

	it("counts entries across sections", () => {
		expect(countManualEntries(sections)).toBe(3);
		expect(countManualEntries([])).toBe(0);
	});
});
