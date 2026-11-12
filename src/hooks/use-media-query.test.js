import { act, renderHook } from "@testing-library/react";
import { DESKTOP_QUERY, useMediaQuery } from "./use-media-query";

function installMatchMedia(matches) {
	const listeners = new Set();
	window.matchMedia = jest.fn(query => ({
		matches,
		media: query,
		addEventListener: (type, listener) => { if (type === "change") listeners.add(listener); },
		removeEventListener: (type, listener) => { if (type === "change") listeners.delete(listener); }
	}));
	return listeners;
}

describe("useMediaQuery", () => {
	afterEach(() => { delete window.matchMedia; });

	it("exposes the desktop breakpoint", () => {
		expect(DESKTOP_QUERY).toBe("(min-width: 64rem)");
	});

	it("returns false when matchMedia is unavailable", () => {
		const {result} = renderHook(() => useMediaQuery(DESKTOP_QUERY));
		expect(result.current).toBe(false);
	});

	it("follows the query result and its changes", () => {
		const listeners = installMatchMedia(true);
		const {result, unmount} = renderHook(() => useMediaQuery(DESKTOP_QUERY));
		expect(result.current).toBe(true);

		act(() => listeners.forEach(listener => listener({matches: false})));
		expect(result.current).toBe(false);

		unmount();
		expect(listeners.size).toBe(0);
	});
});
