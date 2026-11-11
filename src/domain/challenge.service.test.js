import {
	checkpointView,
	daysToSeconds,
	elapsedSeconds,
	formatDuration,
	isRecordBeaten,
	secondsToDays
} from "./challenge.service";

const DAY = 86400;
const baseNow = Date.parse("2026-11-11T12:00:00Z");

describe("challenge run time derivation", () => {
	it("derives the current run length from the persisted start and a reference time", () => {
		expect(elapsedSeconds("2026-11-11T12:00:00Z", baseNow)).toBe(0);
		expect(elapsedSeconds("2026-10-15T12:00:00Z", baseNow)).toBe(27 * DAY);
		expect(elapsedSeconds("2026-11-12T12:00:00Z", baseNow)).toBe(0);
		expect(elapsedSeconds("not-a-date", baseNow)).toBe(0);
	});

	it("never uses a persisted counter, so the same start yields a longer run later", () => {
		expect(elapsedSeconds("2026-11-01T12:00:00Z", baseNow)).toBe(10 * DAY);
		expect(elapsedSeconds("2026-11-01T12:00:00Z", baseNow + 3 * DAY * 1000)).toBe(13 * DAY);
	});

	it("formats a duration without progress or countdown semantics", () => {
		expect(formatDuration(47 * DAY)).toBe("47 days");
		expect(formatDuration(DAY)).toBe("1 day");
		expect(formatDuration(3 * 3600 + 12 * 60)).toBe("3 hours");
		expect(formatDuration(90)).toBe("1 min");
		expect(formatDuration(12)).toBe("12 s");
		expect(formatDuration(-5)).toBe("0 s");
	});
});

describe("challenge run records", () => {
	it("reports the record as beaten only while the current run is longer", () => {
		expect(isRecordBeaten(47 * DAY, 63 * DAY)).toBe(false);
		expect(isRecordBeaten(64 * DAY, 63 * DAY)).toBe(true);
		expect(isRecordBeaten(63 * DAY, 63 * DAY)).toBe(false);
		expect(isRecordBeaten(10, 0)).toBe(true);
	});

	it("treats a checkpoint as a threshold, never as progress", () => {
		expect(checkpointView({currentRunSeconds: 47 * DAY, checkpointSeconds: 90 * DAY, checkpointRewardXp: 100, checkpointAwarded: false}))
			.toEqual({configured: true, reached: false, rewardXp: 100, claimable: false, awarded: false});
		expect(checkpointView({currentRunSeconds: 91 * DAY, checkpointSeconds: 90 * DAY, checkpointRewardXp: 100, checkpointAwarded: false}))
			.toEqual({configured: true, reached: true, rewardXp: 100, claimable: true, awarded: false});
		expect(checkpointView({currentRunSeconds: 91 * DAY, checkpointSeconds: 90 * DAY, checkpointRewardXp: 100, checkpointAwarded: true}).claimable).toBe(false);
		expect(checkpointView({currentRunSeconds: 91 * DAY, checkpointSeconds: null, checkpointRewardXp: 0, checkpointAwarded: false}))
			.toEqual({configured: false, reached: false, rewardXp: 0, claimable: false, awarded: false});
	});

	it("converts days for checkpoint configuration", () => {
		expect(daysToSeconds(90)).toBe(90 * DAY);
		expect(daysToSeconds(0)).toBeNull();
		expect(daysToSeconds("")).toBeNull();
		expect(secondsToDays(63 * DAY + 300)).toBe(63);
		expect(secondsToDays(null)).toBe(0);
	});
});
