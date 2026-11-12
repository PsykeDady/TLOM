import { useEffect, useState } from "react";

/** Breakpoint where the navigation becomes a permanent sidebar. Keep in sync with game-shell.css. */
export const DESKTOP_QUERY = "(min-width: 64rem)";

function readMatches(query) {
	if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
	try {
		return window.matchMedia(query).matches;
	} catch (error) {
		return false;
	}
}

/** Subscribes to a CSS media query; returns false when matchMedia is unavailable (SSR, old browsers, jsdom). */
export function useMediaQuery(query) {
	const [matches, setMatches] = useState(() => readMatches(query));

	useEffect(() => {
		if (typeof window === "undefined" || typeof window.matchMedia !== "function") return undefined;
		let list;
		try {
			list = window.matchMedia(query);
		} catch (error) {
			return undefined;
		}
		const onChange = event => setMatches(event.matches);
		setMatches(list.matches);
		if (typeof list.addEventListener === "function") {
			list.addEventListener("change", onChange);
			return () => list.removeEventListener("change", onChange);
		}
		if (typeof list.addListener === "function") {
			list.addListener(onChange);
			return () => list.removeListener(onChange);
		}
		return undefined;
	}, [query]);

	return matches;
}
