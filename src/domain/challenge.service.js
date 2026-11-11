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
