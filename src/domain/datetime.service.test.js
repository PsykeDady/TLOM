import { formatDateOnly, formatDateTime, nextQuarterHour, toDate, toLocalDateTimeInput } from "./datetime.service";

describe("datetime formatting", () => {
	it("parses the value shapes the API can return", () => {
		expect(toDate(0)).toBeInstanceOf(Date);
		expect(toDate("2026-01-02T10:30:00Z")).toBeInstanceOf(Date);
		expect(toDate(new Date("2026-01-02T10:30:00Z"))).toBeInstanceOf(Date);
		expect(toDate(null)).toBeNull();
		expect(toDate("")).toBeNull();
		expect(toDate("not a date")).toBeNull();
		expect(toDate(new Date("nope"))).toBeNull();
		expect(toDate(undefined)).toBeNull();
	});

	it("never renders the word undefined for missing dates", () => {
		expect(formatDateTime(undefined)).toBeNull();
		expect(formatDateTime(null, "it")).toBeNull();
		expect(formatDateOnly("", "it")).toBeNull();
	});

	it("builds input values and never returns an invalid one", () => {
		const local = new Date(2026, 2, 4, 9, 5);
		expect(toLocalDateTimeInput(local)).toBe("2026-03-04T09:05");
		expect(toLocalDateTimeInput("not a date")).toBe("");
		expect(toLocalDateTimeInput(null)).toBe("");
	});

	it("rounds new activities to the next quarter hour", () => {
		expect(nextQuarterHour(new Date(2026, 2, 4, 9, 5, 30)).getMinutes()).toBe(15);
		expect(nextQuarterHour(new Date(2026, 2, 4, 9, 44, 10)).getMinutes()).toBe(45);
		expect(nextQuarterHour(new Date(2026, 2, 4, 9, 59)).getHours()).toBe(10);
		expect(nextQuarterHour(new Date(2026, 2, 4, 9, 30, 1)).getMinutes()).toBe(45);
	});

	it("formats a real date in the requested locale", () => {
		const formatted = formatDateTime("2026-03-04T09:15:00Z", "en");
		expect(formatted).toContain("2026");
		expect(formatDateOnly("2026-03-04T09:15:00Z", "en")).not.toContain(":");
	});
});
