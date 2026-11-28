/** Indirection so tests can observe a full page reload without touching window.location. */
export const appReloader = {
	reload: () => window.location.reload()
};

/**
 * Destructive actions (account reset, database reset) invalidate every cached context, so the simplest
 * consistent answer is a full reload: all providers mount again and re-read the server state.
 */
export function reloadApp() {
	appReloader.reload();
}
