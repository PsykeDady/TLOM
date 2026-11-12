import { useCallback, useContext, useEffect, useState } from "react";
import { tlomApi } from "../../../api/tlom-api.client";
import { LocalizationContext } from "../../../context/localization.context";
import { formatDateOnly } from "../../../domain/datetime.service";

const ERROR_KEYS = {
	"INVALID_JOIN_CODE": "party.error.invalidJoinCode",
	"PARTY_NOT_FOUND": "party.error.notFound",
	"INVALID_PARTY_REQUEST": "party.error.invalidParty",
	"INVALID_CAMPAIGN_REQUEST": "party.error.invalidCampaign",
	"PARTY_CAMPAIGN_NOT_FOUND": "party.error.campaignNotFound",
	"INVALID_MISSION_REQUEST": "party.error.invalidMission",
	"PARTY_OCCURRENCE_NOT_FOUND": "party.error.occurrenceNotFound",
	"INVALID_PURCHASE_REQUEST": "party.error.invalidPurchase",
	"STORE_NOT_FOUND": "party.error.storeNotFound",
	"STORE_ITEM_NOT_FOUND": "party.error.itemNotFound",
	"STORE_ITEM_NOT_IN_STORE": "party.error.itemNotSold",
	"INSUFFICIENT_FUNDS": "party.error.insufficientFunds"
};

function createPartyPurchaseRequestId() {
	const values = new Uint32Array(4);
	window.crypto.getRandomValues(values);
	return `party-purchase-${Array.from(values).map(value => value.toString(36)).join("")}`;
}

function OccurrenceBadge({status}) {
	const {t} = useContext(LocalizationContext);
	const completed = status === "COMPLETED";
	return <span className={`status-badge ${completed ? "status-badge--completed" : "status-badge--pending"}`}>{completed ? t("party.occurrence.completed") : t("party.occurrence.ready")}</span>;
}

function PartiesTabComponent() {
	const {t, locale} = useContext(LocalizationContext);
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

	const errorText = useCallback(error => {
		const key = ERROR_KEYS[error?.message];
		return key ? t(key) : (error?.message ?? t("error.generic"));
	}, [t]);

	const refresh = useCallback(async () => {
		try { setParties(await tlomApi.myParties()); } catch (error) { setFeedback({warning: true, text: errorText(error)}); }
	}, [errorText]);

	const loadCampaigns = async partyId => {
		try { setCampaigns(await tlomApi.partyCampaigns(partyId)); } catch (error) { setCampaigns([]); setFeedback({warning: true, text: errorText(error)}); }
	};

	const loadEconomy = async partyId => {
		try {
			const [wallet, store] = await Promise.all([tlomApi.partyWallet(partyId), tlomApi.partyStores(partyId)]);
			setPartyWallet(wallet);
			setPartyStore(store);
		} catch (error) { setPartyWallet(null); setPartyStore(null); setFeedback({warning: true, text: errorText(error)}); }
	};

	useEffect(() => { refresh(); }, [refresh]);

	const openParty = async partyId => {
		setSelectedPartyId(partyId);
		setDetails(null);
		setCampaigns([]);
		setSelectedCampaignId(null);
		setCampaignDetails(null);
		setPartyWallet(null);
		setPartyStore(null);
		try { setDetails(await tlomApi.partyDetails(partyId)); } catch (error) { setFeedback({warning: true, text: errorText(error)}); }
		await loadCampaigns(partyId);
		await loadEconomy(partyId);
	};

	const openCampaign = async campaignId => {
		setSelectedCampaignId(campaignId);
		setCampaignDetails(null);
		setMissionName("");
		setMissionGoals("");
		try { setCampaignDetails(await tlomApi.partyCampaignDetails(selectedPartyId, campaignId)); } catch (error) { setFeedback({warning: true, text: errorText(error)}); }
	};

	const createParty = async () => {
		if (!createName.trim()) return;
		setBusy(true);
		try {
			const created = await tlomApi.createParty(createName.trim());
			setCreateName("");
			setFeedback({warning: false, text: t("party.feedback.created")});
			await refresh();
			setSelectedPartyId(created.id);
			setDetails(created);
			setSelectedCampaignId(null);
			setCampaignDetails(null);
			await loadCampaigns(created.id);
			await loadEconomy(created.id);
		} catch (error) { setFeedback({warning: true, text: errorText(error)}); } finally { setBusy(false); }
	};

	const joinParty = async () => {
		if (!joinCode.trim()) return;
		setBusy(true);
		try {
			const joined = await tlomApi.joinParty(joinCode.trim());
			setJoinCode("");
			setFeedback({warning: false, text: t("party.feedback.joined")});
			await refresh();
			setSelectedPartyId(joined.id);
			setDetails(joined);
			setSelectedCampaignId(null);
			setCampaignDetails(null);
			await loadCampaigns(joined.id);
			await loadEconomy(joined.id);
		} catch (error) { setFeedback({warning: true, text: errorText(error)}); } finally { setBusy(false); }
	};

	const createCampaign = async () => {
		if (!campaignName.trim() || !selectedPartyId) return;
		setBusy(true);
		try {
			await tlomApi.createPartyCampaign(selectedPartyId, campaignName.trim());
			setCampaignName("");
			setSelectedCampaignId(null);
			setCampaignDetails(null);
			setFeedback({warning: false, text: t("party.feedback.campaignCreated")});
			await loadCampaigns(selectedPartyId);
		} catch (error) { setFeedback({warning: true, text: errorText(error)}); } finally { setBusy(false); }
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
			setFeedback({warning: false, text: t("party.feedback.missionAdded")});
		} catch (error) { setFeedback({warning: true, text: errorText(error)}); } finally { setBusy(false); }
	};

	const completeOccurrence = async occurrenceId => {
		if (!selectedPartyId || !selectedCampaignId) return;
		setBusy(true);
		try {
			const result = await tlomApi.completePartyOccurrence(selectedPartyId, selectedCampaignId, occurrenceId);
			setCampaignDetails(result);
			setPartyWallet(await tlomApi.partyWallet(selectedPartyId));
			setFeedback({warning: false, text: t("party.feedback.occurrenceCompleted")});
		} catch (error) { setFeedback({warning: true, text: errorText(error)}); } finally { setBusy(false); }
	};

	const purchasePartyItem = async (storeId, item) => {
		if (!selectedPartyId) return;
		setBusy(true);
		try {
			const result = await tlomApi.purchasePartyItem(selectedPartyId, storeId, item.id, createPartyPurchaseRequestId());
			setPartyWallet(result.wallet);
			setFeedback({warning: false, text: t("party.feedback.purchased", {name: item.name})});
		} catch (error) { setFeedback({warning: true, text: errorText(error)}); } finally { setBusy(false); }
	};

	const memberCountLabel = count => count === 1 ? t("party.memberCountOne") : t("party.memberCountOther", {count});

	return <section className="game-page">
		<p className="section-eyebrow">{t("party.eyebrow")}</p>
		<h2 className="game-page__heading">{t("party.title")}</h2>
		<p className="game-page__intro">{t("party.intro")}</p>

		{feedback && <output className={`notice ${feedback.warning ? "notice--warning" : ""}`}>{feedback.text}</output>}

		<section className="game-card">
			<h3>{t("party.yourParties")}</h3>
			{parties.length === 0
				? <p className="muted">{t("party.noParties")}</p>
				: parties.map(party => <button type="button" key={party.id} className="party-list__item" onClick={() => openParty(party.id)} aria-pressed={selectedPartyId === party.id}>
					<span className="party-list__name">{party.name}</span>
					<span className="muted">{party.isCreator ? t("party.createdByYou") : t("party.member")} · {memberCountLabel(party.memberCount)}</span>
				</button>)}
		</section>

		<section className="game-card">
			<h3>{t("party.createTitle")}</h3>
			<div className="party-form">
				<input type="text" value={createName} onChange={event => setCreateName(event.target.value)} placeholder={t("party.namePlaceholder")} aria-label={t("party.namePlaceholder")} />
				<button type="button" className="game-button" disabled={busy} onClick={createParty}>{t("party.createAction")}</button>
			</div>
		</section>

		<section className="game-card">
			<h3>{t("party.joinTitle")}</h3>
			<div className="party-form">
				<input type="text" value={joinCode} onChange={event => setJoinCode(event.target.value)} placeholder={t("party.joinCodePlaceholder")} aria-label={t("party.joinCodePlaceholder")} />
				<button type="button" className="game-button game-button--secondary" disabled={busy} onClick={joinParty}>{t("party.joinAction")}</button>
			</div>
		</section>

		{selectedPartyId && <section className="game-card">
			<div className="split-line"><h3>{details ? details.name : t("party.detailsTitle")}</h3>{details && <span className="type-badge">{details.isCreator ? t("party.createdByYou") : t("party.member")}</span>}</div>
			{details && <div className="party-join-code"><span className="muted">{t("party.joinCode")}</span><strong>{details.joinCode}</strong></div>}
			{details && <div className="party-members">
				<h4>{t("party.members")}</h4>
				{details.members.map(member => <div className="party-member" key={member.playerId}>
					<span className="art-slot" aria-hidden="true">{member.displayName ? member.displayName.charAt(0).toUpperCase() : "?"}</span>
					<div className="party-member__identity"><strong>{member.displayName}{member.isCreator ? t("party.creatorSuffix") : ""}</strong><span className="muted">{t("party.joined", {date: formatDateOnly(member.joinedAt, locale) ?? t("common.unknownDate")})}</span></div>
				</div>)}
			</div>}
			<div className="party-economy">
				<h4>{t("party.wallet")}</h4>
				{partyWallet
					? <div className="party-wallet">
						{partyWallet.balances.map(balance => <div className="split-line" key={balance.currencyId}>
							<strong>{balance.name}</strong>
							<span>{balance.symbol} {balance.balance}</span>
						</div>)}
						<p className="muted">{t("party.walletShared", {count: partyWallet.ledgerEntryCount, detail: partyWallet.ledgerEntryCount === 1 ? t("party.ledgerEntryOne") : t("party.ledgerEntryOther", {count: partyWallet.ledgerEntryCount})})}</p>
					</div>
					: <p className="muted">{t("party.walletUnavailable")}</p>}
			</div>
			<div className="party-economy">
				<h4>{t("party.store")}</h4>
				{partyStore
					? partyStore.stores.map(store => <div key={store.id}>
						{store.itemIds.map(itemId => {
							const item = partyStore.storeItems.find(candidate => candidate.id === itemId);
							if (!item) return null;
							return <div className="party-store__item" key={item.id}>
								<div className="party-store__content"><strong>{item.name}</strong>{item.description && <p className="muted">{item.description}</p>}</div>
								<span className="muted">{t("party.price", {amount: item.price.amount})}</span>
								<button type="button" className="game-button game-button--secondary" disabled={busy} onClick={() => purchasePartyItem(store.id, item)}>{t("party.buy")}</button>
							</div>;
						})}
					</div>)
					: <p className="muted">{t("party.storeUnavailable")}</p>}
			</div>
			<div className="party-campaigns">
				<h4>{t("party.campaigns")}</h4>
				<div className="party-form">
					<input type="text" value={campaignName} onChange={event => setCampaignName(event.target.value)} placeholder={t("party.campaignNamePlaceholder")} aria-label={t("party.campaignNamePlaceholder")} />
					<button type="button" className="game-button game-button--secondary" disabled={busy} onClick={createCampaign}>{t("party.newCampaign")}</button>
				</div>
				{campaigns.length === 0
					? <p className="muted">{t("party.noCampaigns")}</p>
					: campaigns.map(campaign => <button type="button" key={campaign.id} className="party-list__item" onClick={() => openCampaign(campaign.id)} aria-pressed={selectedCampaignId === campaign.id}>
						<span className="party-list__name">{campaign.name}</span>
						<span className="muted">{campaign.isCreator ? t("party.createdByYou") : t("party.shared")}</span>
					</button>)}
			</div>
			{selectedCampaignId && <div className="party-campaigns">
				<div className="split-line"><h4>{campaignDetails ? campaignDetails.name : t("party.campaign")}</h4>{campaignDetails && <span className="type-badge">{t("party.shared")}</span>}</div>
				{campaignDetails && <div className="party-hierarchy">
					{campaignDetails.missions.length === 0 && <p className="muted">{t("party.noMissions")}</p>}
					{campaignDetails.missions.map(mission => <div className="party-mission" key={mission.id}>
						<h5>{mission.name}</h5>
						{mission.goals.map(goal => {
							const pending = goal.occurrences.find(occurrence => occurrence.status === "PENDING");
							return <div className="party-goal" key={goal.id}>
								<div className="split-line"><strong>{goal.name}</strong><OccurrenceBadge status={goal.occurrences[0]?.status} /></div>
								{goal.description && <p className="muted">{goal.description}</p>}
								{goal.rewardAmount > 0 && <p className="muted">{t("party.worth", {amount: goal.rewardAmount})}</p>}
								{pending && <button type="button" className="game-button game-button--secondary" disabled={busy} onClick={() => completeOccurrence(pending.id)}>{t("common.complete")}</button>}
							</div>;
						})}
					</div>)}
				</div>}
				<div className="party-form">
					<input type="text" value={missionName} onChange={event => setMissionName(event.target.value)} placeholder={t("party.missionNamePlaceholder")} aria-label={t("party.missionNamePlaceholder")} />
					<textarea value={missionGoals} onChange={event => setMissionGoals(event.target.value)} placeholder={t("party.goalNamesPlaceholder")} aria-label={t("party.goalNamesPlaceholder")} />
					<input type="number" min="0" step="1" value={missionReward} onChange={event => setMissionReward(event.target.value)} placeholder={t("party.rewardPlaceholder")} aria-label={t("party.rewardLabel")} />
					<button type="button" className="game-button game-button--secondary" disabled={busy} onClick={createMission}>{t("party.addMission")}</button>
				</div>
			</div>}
		</section>}
	</section>;
}

export default PartiesTabComponent;
