export const SECONDS_PER_DAY = 86400;

export function elapsedSeconds(startedAt, now = Date.now()) {
	const start = typeof startedAt === "number" ? startedAt : Date.parse(startedAt);
	if (!Number.isFinite(start) || !Number.isFinite(now)) return 0;
	return Math.max(0, Math.floor((now - start) / 1000));
}

export function formatDuration(seconds) {
	const total = Math.max(0, Math.floor(Number(seconds) || 0));
	const days = Math.floor(total / SECONDS_PER_DAY);
	if (days >= 1) return `${days} day${days === 1 ? "" : "s"}`;
	const hours = Math.floor(total / 3600);
	if (hours >= 1) return `${hours} hour${hours === 1 ? "" : "s"}`;
	const minutes = Math.floor(total / 60);
	if (minutes >= 1) return `${minutes} min`;
	return `${total} s`;
}

export function isRecordBeaten(currentRunSeconds, highScoreSeconds) {
	return Number(currentRunSeconds) > Number(highScoreSeconds || 0);
}

export function checkpointView({currentRunSeconds, checkpointSeconds, checkpointRewardXp, checkpointAwarded}) {
	const configured = Number.isFinite(checkpointSeconds) && checkpointSeconds > 0;
	const reached = configured && Number(currentRunSeconds) >= checkpointSeconds;
	const rewardXp = Number(checkpointRewardXp) || 0;
	return {
		configured,
		reached,
		rewardXp,
		claimable: reached && !checkpointAwarded && rewardXp > 0,
		awarded: Boolean(checkpointAwarded)
	};
}

export function daysToSeconds(days) {
	const value = Number(days);
	return Number.isFinite(value) && value > 0 ? Math.floor(value) * SECONDS_PER_DAY : null;
}

export function secondsToDays(seconds) {
	const value = Number(seconds);
	return Number.isFinite(value) && value > 0 ? Math.floor(value / SECONDS_PER_DAY) : 0;
}

export const DURATION_UNITS = ["minutes", "hours", "days"];

const UNIT_SECONDS = {minutes: 60, hours: 3600, days: SECONDS_PER_DAY};

export function durationToSeconds(amount, unit = "days") {
	const value = Number(amount);
	const factor = UNIT_SECONDS[unit];
	if (!Number.isFinite(value) || value <= 0 || !factor) return null;
	return Math.floor(value) * factor;
}

/** Splits seconds into the largest unit that divides them exactly (minutes when nothing fits). */
export function splitDuration(seconds) {
	const total = Math.max(0, Math.floor(Number(seconds) || 0));
	if (total === 0) return {amount: 0, unit: "minutes"};
	if (total % SECONDS_PER_DAY === 0) return {amount: total / SECONDS_PER_DAY, unit: "days"};
	if (total % 3600 === 0) return {amount: total / 3600, unit: "hours"};
	return {amount: Math.max(1, Math.round(total / 60)), unit: "minutes"};
}

/** Localized duration using the translation function (e.g. "2 giorni", "3 ore"). */
export function durationText(seconds, t) {
	const total = Math.max(0, Math.floor(Number(seconds) || 0));
	const days = Math.floor(total / SECONDS_PER_DAY);
	if (days >= 1) return t("duration.days", {count: days});
	const hours = Math.floor(total / 3600);
	if (hours >= 1) return t("duration.hours", {count: hours});
	const minutes = Math.floor(total / 60);
	if (minutes >= 1) return t("duration.minutes", {count: minutes});
	return t("duration.seconds", {count: total});
}
