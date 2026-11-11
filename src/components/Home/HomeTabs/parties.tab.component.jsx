import { useEffect, useState } from "react";
import { tlomApi } from "../../../api/tlom-api.client";

const friendlyError = code => ({
	"INVALID_JOIN_CODE": "That join code doesn't match any party.",
	"PARTY_NOT_FOUND": "Party not found.",
	"INVALID_PARTY_REQUEST": "Choose a valid party name.",
	"INVALID_CAMPAIGN_REQUEST": "Choose a valid campaign name.",
	"PARTY_CAMPAIGN_NOT_FOUND": "Campaign not found.",
	"INVALID_MISSION_REQUEST": "Choose a mission name and at least one goal.",
	"PARTY_OCCURRENCE_NOT_FOUND": "Occurrence not found.",
	"INVALID_PURCHASE_REQUEST": "That purchase request is not valid.",
	"STORE_NOT_FOUND": "Party store not found.",
	"STORE_ITEM_NOT_FOUND": "Party store item not found.",
	"STORE_ITEM_NOT_IN_STORE": "That item is not sold by this store.",
	"INSUFFICIENT_FUNDS": "The Party wallet does not have enough coins."
}[code] || code);

function createPartyPurchaseRequestId() {
	const values = new Uint32Array(4);
	window.crypto.getRandomValues(values);
	return `party-purchase-${Array.from(values).map(value => value.toString(36)).join("")}`;
}

function formatJoined(joinedAt) {
	if (!joinedAt) return "";
	const date = new Date(joinedAt);
	return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString(undefined, {year: "numeric", month: "short", day: "numeric"});
}

function occurrenceLabel(status) {
	return status === "COMPLETED" ? "Completed" : "Ready";
}

function occurrenceClass(status) {
	return status === "COMPLETED" ? "status-badge--completed" : "status-badge--pending";
}

function PartiesTabComponent() {
	const [parties, setParties] = useState([]);
	const [details, setDetails] = useState(null);
	const [selectedPartyId, setSelectedPartyId] = useState(null);
	const [campaigns, setCampaigns] = useState([]);
	const [selectedCampaignId, setSelectedCampaignId] = useState(null);
	const [campaignDetails, setCampaignDetails] = useState(null);
	const [partyWallet, setPartyWallet] = useState(null);
	const [partyStore, setPartyStore] = useState(null);
	const [feedback, setFeedback] = useState(null);
	const [createName, setCreateName] = useState("");
	const [joinCode, setJoinCode] = useState("");
	const [campaignName, setCampaignName] = useState("");
	const [missionName, setMissionName] = useState("");
	const [missionGoals, setMissionGoals] = useState("");
	const [missionReward, setMissionReward] = useState("5");
	const [busy, setBusy] = useState(false);

	const refresh = async () => {
		try { setParties(await tlomApi.myParties()); } catch (error) { setFeedback({warning: true, text: friendlyError(error.message)}); }
	};

	const loadCampaigns = async partyId => {
		try { setCampaigns(await tlomApi.partyCampaigns(partyId)); } catch (error) { setCampaigns([]); setFeedback({warning: true, text: friendlyError(error.message)}); }
	};

	const loadEconomy = async partyId => {
		try {
			const [wallet, store] = await Promise.all([tlomApi.partyWallet(partyId), tlomApi.partyStores(partyId)]);
			setPartyWallet(wallet);
			setPartyStore(store);
		} catch (error) { setPartyWallet(null); setPartyStore(null); setFeedback({warning: true, text: friendlyError(error.message)}); }
	};

	useEffect(() => { refresh(); }, []);

	const openParty = async partyId => {
		setSelectedPartyId(partyId);
		setDetails(null);
		setCampaigns([]);
		setSelectedCampaignId(null);
		setCampaignDetails(null);
		setPartyWallet(null);
		setPartyStore(null);
		try { setDetails(await tlomApi.partyDetails(partyId)); } catch (error) { setFeedback({warning: true, text: friendlyError(error.message)}); }
		await loadCampaigns(partyId);
		await loadEconomy(partyId);
	};

	const openCampaign = async campaignId => {
		setSelectedCampaignId(campaignId);
		setCampaignDetails(null);
		setMissionName("");
		setMissionGoals("");
		try { setCampaignDetails(await tlomApi.partyCampaignDetails(selectedPartyId, campaignId)); } catch (error) { setFeedback({warning: true, text: friendlyError(error.message)}); }
	};

	const createParty = async () => {
		if (!createName.trim()) return;
		setBusy(true);
		try {
			const created = await tlomApi.createParty(createName.trim());
			setCreateName("");
			setFeedback({warning: false, text: "Party created. Share the join code to invite members."});
			await refresh();
			setSelectedPartyId(created.id);
			setDetails(created);
			setSelectedCampaignId(null);
			setCampaignDetails(null);
			await loadCampaigns(created.id);
			await loadEconomy(created.id);
		} catch (error) { setFeedback({warning: true, text: friendlyError(error.message)}); } finally { setBusy(false); }
	};

	const joinParty = async () => {
		if (!joinCode.trim()) return;
		setBusy(true);
		try {
			const joined = await tlomApi.joinParty(joinCode.trim());
			setJoinCode("");
			setFeedback({warning: false, text: "Party joined. You are now a member."});
			await refresh();
			setSelectedPartyId(joined.id);
			setDetails(joined);
			setSelectedCampaignId(null);
			setCampaignDetails(null);
			await loadCampaigns(joined.id);
			await loadEconomy(joined.id);
		} catch (error) { setFeedback({warning: true, text: friendlyError(error.message)}); } finally { setBusy(false); }
	};

	const createCampaign = async () => {
		if (!campaignName.trim() || !selectedPartyId) return;
		setBusy(true);
		try {
			await tlomApi.createPartyCampaign(selectedPartyId, campaignName.trim());
			setCampaignName("");
			setSelectedCampaignId(null);
			setCampaignDetails(null);
			setFeedback({warning: false, text: "Party campaign created."});
			await loadCampaigns(selectedPartyId);
		} catch (error) { setFeedback({warning: true, text: friendlyError(error.message)}); } finally { setBusy(false); }
	};

	const createMission = async () => {
		if (!missionName.trim() || !selectedPartyId || !selectedCampaignId) return;
		const reward = Number(missionReward);
		const rewardAmount = Number.isFinite(reward) && reward > 0 ? Math.floor(reward) : 0;
		const goals = missionGoals.split("\n").map(name => name.trim()).filter(Boolean).map(name => ({name, rewardAmount}));
		if (goals.length === 0) return;
		setBusy(true);
		try {
			const result = await tlomApi.createPartyMission(selectedPartyId, selectedCampaignId, missionName.trim(), goals);
			setMissionName("");
			setMissionGoals("");
			setCampaignDetails(result);
			setFeedback({warning: false, text: "Mission added."});
		} catch (error) { setFeedback({warning: true, text: friendlyError(error.message)}); } finally { setBusy(false); }
	};

	const completeOccurrence = async occurrenceId => {
		if (!selectedPartyId || !selectedCampaignId) return;
		setBusy(true);
		try {
			const result = await tlomApi.completePartyOccurrence(selectedPartyId, selectedCampaignId, occurrenceId);
			setCampaignDetails(result);
			setPartyWallet(await tlomApi.partyWallet(selectedPartyId));
			setFeedback({warning: false, text: "Occurrence completed. The reward belongs to the Party."});
		} catch (error) { setFeedback({warning: true, text: friendlyError(error.message)}); } finally { setBusy(false); }
	};

	const purchasePartyItem = async (storeId, item) => {
		if (!selectedPartyId) return;
		setBusy(true);
		try {
			const result = await tlomApi.purchasePartyItem(selectedPartyId, storeId, item.id, createPartyPurchaseRequestId());
			setPartyWallet(result.wallet);
			setFeedback({warning: false, text: `${item.name} purchased with Party funds.`});
		} catch (error) { setFeedback({warning: true, text: friendlyError(error.message)}); } finally { setBusy(false); }
	};

	return <section className="game-page">
		<p className="section-eyebrow">Progress together</p>
		<h2 className="game-page__heading">Party</h2>
		<p className="game-page__intro">Adventure with others. A shared Party never touches your personal legend.</p>

		{feedback && <output className={`notice ${feedback.warning ? "notice--warning" : ""}`}>{feedback.text}</output>}

		<section className="game-card">
			<h3>Your parties</h3>
			{parties.length === 0
				? <p className="muted">No parties yet. Create one or join with a code.</p>
				: parties.map(party => <button type="button" key={party.id} className="party-list__item" onClick={() => openParty(party.id)} aria-pressed={selectedPartyId === party.id}>
					<span className="party-list__name">{party.name}</span>
					<span className="muted">{party.isCreator ? "Created by you" : "Member"} · {party.memberCount} member{party.memberCount === 1 ? "" : "s"}</span>
				</button>)}
		</section>

		<section className="game-card">
			<h3>Create a party</h3>
			<div className="party-form">
				<input type="text" value={createName} onChange={event => setCreateName(event.target.value)} placeholder="Party name" aria-label="Party name" />
				<button type="button" className="game-button" disabled={busy} onClick={createParty}>Create Party</button>
			</div>
		</section>

		<section className="game-card">
			<h3>Join a party</h3>
			<div className="party-form">
				<input type="text" value={joinCode} onChange={event => setJoinCode(event.target.value)} placeholder="Join code" aria-label="Join code" />
				<button type="button" className="game-button game-button--secondary" disabled={busy} onClick={joinParty}>Join Party</button>
			</div>
		</section>

		{selectedPartyId && <section className="game-card">
			<div className="split-line"><h3>{details ? details.name : "Party details"}</h3>{details && (details.isCreator ? <span className="type-badge">Created by you</span> : <span className="type-badge">Member</span>)}</div>
			{details && <div className="party-join-code"><span className="muted">Join code</span><strong>{details.joinCode}</strong></div>}
			{details && <div className="party-members">
				<h4>Members</h4>
				{details.members.map(member => <div className="party-member" key={member.playerId}>
					<span className="art-slot" aria-hidden="true">{member.displayName ? member.displayName.charAt(0).toUpperCase() : "?"}</span>
					<div className="party-member__identity"><strong>{member.displayName}{member.isCreator ? " · creator" : ""}</strong><span className="muted">Joined {formatJoined(member.joinedAt)}</span></div>
				</div>)}
			</div>}
			<div className="party-economy">
				<h4>Party Wallet</h4>
				{partyWallet
					? <div className="party-wallet">
						{partyWallet.balances.map(balance => <div className="split-line" key={balance.currencyId}>
							<strong>{balance.name}</strong>
							<span>{balance.symbol} {balance.balance}</span>
						</div>)}
						<p className="muted">Shared by every member · {partyWallet.ledgerEntryCount} ledger entr{partyWallet.ledgerEntryCount === 1 ? "y" : "ies"}</p>
					</div>
					: <p className="muted">Party economy unavailable.</p>}
			</div>
			<div className="party-economy">
				<h4>Party Store</h4>
				{partyStore
					? partyStore.stores.map(store => <div key={store.id}>
						{store.itemIds.map(itemId => {
							const item = partyStore.storeItems.find(candidate => candidate.id === itemId);
							if (!item) return null;
							return <div className="party-store__item" key={item.id}>
								<div className="party-store__content"><strong>{item.name}</strong>{item.description && <p className="muted">{item.description}</p>}</div>
								<span className="muted">{item.price.amount} coins</span>
								<button type="button" className="game-button game-button--secondary" disabled={busy} onClick={() => purchasePartyItem(store.id, item)}>Buy</button>
							</div>;
						})}
					</div>)
					: <p className="muted">Party store unavailable.</p>}
			</div>
			<div className="party-campaigns">
				<h4>Campaigns</h4>
				<div className="party-form">
					<input type="text" value={campaignName} onChange={event => setCampaignName(event.target.value)} placeholder="Campaign name" aria-label="Campaign name" />
					<button type="button" className="game-button game-button--secondary" disabled={busy} onClick={createCampaign}>New Campaign</button>
				</div>
				{campaigns.length === 0
					? <p className="muted">No campaigns yet.</p>
					: campaigns.map(campaign => <button type="button" key={campaign.id} className="party-list__item" onClick={() => openCampaign(campaign.id)} aria-pressed={selectedCampaignId === campaign.id}>
						<span className="party-list__name">{campaign.name}</span>
						<span className="muted">{campaign.isCreator ? "Created by you" : "Shared"}</span>
					</button>)}
			</div>
			{selectedCampaignId && <div className="party-campaigns">
				<div className="split-line"><h4>{campaignDetails ? campaignDetails.name : "Campaign"}</h4>{campaignDetails && <span className="type-badge">Shared</span>}</div>
				{campaignDetails && <div className="party-hierarchy">
					{campaignDetails.missions.length === 0 && <p className="muted">No missions yet. Add one below.</p>}
					{campaignDetails.missions.map(mission => <div className="party-mission" key={mission.id}>
						<h5>{mission.name}</h5>
						{mission.goals.map(goal => {
							const pending = goal.occurrences.find(occurrence => occurrence.status === "PENDING");
							return <div className="party-goal" key={goal.id}>
								<div className="split-line"><strong>{goal.name}</strong><span className={`status-badge ${occurrenceClass(goal.occurrences[0]?.status)}`}>{occurrenceLabel(goal.occurrences[0]?.status)}</span></div>
								{goal.description && <p className="muted">{goal.description}</p>}
								{goal.rewardAmount > 0 && <p className="muted">Worth {goal.rewardAmount} Party Coins to the Party</p>}
								{pending && <button type="button" className="game-button game-button--secondary" disabled={busy} onClick={() => completeOccurrence(pending.id)}>Complete</button>}
							</div>;
						})}
					</div>)}
				</div>}
				<div className="party-form">
					<input type="text" value={missionName} onChange={event => setMissionName(event.target.value)} placeholder="Mission name" aria-label="Mission name" />
					<textarea value={missionGoals} onChange={event => setMissionGoals(event.target.value)} placeholder="Goal names (one per line)" aria-label="Goal names" />
					<input type="number" min="0" step="1" value={missionReward} onChange={event => setMissionReward(event.target.value)} placeholder="Reward" aria-label="Party Coin reward for each goal" />
					<button type="button" className="game-button game-button--secondary" disabled={busy} onClick={createMission}>Add Mission</button>
				</div>
			</div>}
		</section>}
	</section>;
}

export default PartiesTabComponent;
