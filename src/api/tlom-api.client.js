const API_URL = process.env.REACT_APP_TLOM_API_URL || "http://localhost:8080/api/v1";
const cache = new Map();
let accessToken = null;

export function setAccessToken(token) {
	accessToken = token || null;
	cache.clear();
}

function headers(options = {}) {
	return {Accept: "application/json", ...(accessToken ? {Authorization: `Bearer ${accessToken}`} : {}), ...options.headers};
}

async function request(path, options = {}) {
	const response = await fetch(`${API_URL}${path}`, {...options, headers: headers(options)});
	if (!response.ok) throw new Error((await response.json().catch(() => ({}))).code || "API_REQUEST_FAILED");
	return response.status === 204 ? null : response.json();
}

export async function getCached(path) {
	const cached = cache.get(path);
	const response = await fetch(`${API_URL}${path}`, {headers: headers({headers: {...(cached?.etag ? {"If-None-Match": cached.etag} : {})}})});
	if (response.status === 304 && cached) return cached.data;
	if (!response.ok) throw new Error("API_REQUEST_FAILED");
	const data = await response.json();
	cache.set(path, {etag: response.headers.get("ETag"), data});
	return data;
}

async function updateAvatar(avatar) {
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), 10000);
	try {
		return await request("/me/avatar", {
			method: "PUT",
			headers: {"Content-Type": "application/json"},
			body: JSON.stringify({avatar}),
			signal: controller.signal
		});
	} finally {
		clearTimeout(timeout);
	}
}

export const tlomApi = {
	me: () => getCached("/me"),
	avatarCatalog: () => getCached("/avatar/catalog"),
	avatarAssetUrl: assetId => `${API_URL}/avatar/assets/${encodeURIComponent(assetId)}.svg`,
	updateAvatar,
	localization: locale => getCached(`/localization/${locale}`),
	packages: () => getCached("/packages"),
	journey: () => request("/me/journey"),
	wallet: () => request("/me/wallet"),
	stores: () => getCached("/me/stores"),
	purchases: () => request("/me/purchases"),
	installPackage: (packageId, values = {}) => request(`/packages/${packageId}/install`, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({values})}),
	uninstallPackage: packageId => request(`/packages/${packageId}`, {method: "DELETE"}),
	resetAccount: () => request("/me", {method: "DELETE"}),
	resetDatabase: () => request("/dev/database/reset", {method: "POST"}),
	completeOccurrence: occurrenceId => request(`/goal-occurrences/${occurrenceId}/complete`, {method: "POST", headers: {"X-Request-Id": `complete-${occurrenceId}`}}),
	purchase: (storeId, storeItemId, requestId) => request(`/stores/${storeId}/purchases`, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({storeItemId, requestId})}),
	myParties: () => request("/me/parties"),
	partyDetails: partyId => request(`/parties/${partyId}`),
	createParty: name => request("/parties", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({name})}),
	joinParty: code => request("/parties/join", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({code})}),
	partyCampaigns: partyId => request(`/parties/${partyId}/campaigns`),
	partyCampaignDetails: (partyId, campaignId) => request(`/parties/${partyId}/campaigns/${campaignId}`),
	createPartyCampaign: (partyId, name) => request(`/parties/${partyId}/campaigns`, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({name})}),
	createPartyMission: (partyId, campaignId, name, goals) => request(`/parties/${partyId}/campaigns/${campaignId}/missions`, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({name, goals})}),
	completePartyOccurrence: (partyId, campaignId, occurrenceId) => request(`/parties/${partyId}/campaigns/${campaignId}/occurrences/${occurrenceId}/complete`, {method: "POST", headers: {"X-Request-Id": `complete-party-${occurrenceId}`}}),
	partyWallet: partyId => request(`/parties/${partyId}/wallet`),
	partyStores: partyId => request(`/parties/${partyId}/stores`),
	purchasePartyItem: (partyId, storeId, storeItemId, requestId) => request(`/parties/${partyId}/stores/${storeId}/purchases`, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({storeItemId, requestId})}),
	challenges: () => request("/me/challenges"),
	createChallenge: (name, checkpointSeconds = null, checkpointRewardXp = 0) => request("/challenges", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({name, checkpointSeconds, checkpointRewardXp})}),
	breakChallenge: challengeId => request(`/challenges/${challengeId}/break`, {method: "POST"}),
	claimChallengeCheckpoint: challengeId => request(`/challenges/${challengeId}/checkpoint/claim`, {method: "POST"}),
	setChallengeCheckpoint: (challengeId, checkpointSeconds, checkpointRewardXp) => request(`/challenges/${challengeId}/checkpoint`, {method: "PUT", headers: {"Content-Type": "application/json"}, body: JSON.stringify({checkpointSeconds, checkpointRewardXp})})
};