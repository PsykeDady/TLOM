export function toDate(value) {
	if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
	if (typeof value === "number") {
		const fromNumber = new Date(value);
		return Number.isNaN(fromNumber.getTime()) ? null : fromNumber;
	}
	if (typeof value === "string" && value.trim()) {
		const parsed = new Date(value);
		return Number.isNaN(parsed.getTime()) ? null : parsed;
	}
	return null;
}

/** Locale-aware date/time; returns null when the value is missing or invalid (never "undefined"). */
export function formatDateTime(value, locale = "en", options = {}) {
	const date = toDate(value);
	if (!date) return null;
	const {dateStyle = "medium", timeStyle = "short"} = options;
	try {
		return new Intl.DateTimeFormat(locale, {dateStyle, timeStyle}).format(date);
	} catch (error) {
		return date.toISOString();
	}
}

export function formatDateOnly(value, locale = "en") {
	const date = toDate(value);
	if (!date) return null;
	try {
		return new Intl.DateTimeFormat(locale, {dateStyle: "medium"}).format(date);
	} catch (error) {
		return date.toISOString().slice(0, 10);
	}
}

/** Value for an <input type="datetime-local">; empty string instead of an invalid date. */
export function toLocalDateTimeInput(value) {
	const date = toDate(value);
	if (!date) return "";
	const pad = part => String(part).padStart(2, "0");
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Rounds a date forward to the next quarter hour, so a new activity never defaults to the past. */
export function nextQuarterHour(from = new Date()) {
	const date = new Date(from.getTime());
	date.setSeconds(0, 0);
	date.setMinutes(Math.ceil((date.getMinutes() + 1) / 15) * 15);
	return date;
}
