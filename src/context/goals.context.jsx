import React, { useContext, useEffect, useMemo, useState } from "react";
import GoalConstants from "../constants/goal.const";
import { GoalsBuilder } from "../models/goal.model";
import { createGoalOccurrence } from "../models/goal-occurrence.model";
import {
	completeGoalOccurrenceAndAccountRewards,
	getWalletBalances
} from "../domain/economy.service";
import {
	postponeGoalOccurrence as postponeGoalOccurrenceInDomain,
	skipGoalOccurrence as skipGoalOccurrenceInDomain
} from "../domain/goal.service";
import { ActivityPackagesContext } from "./activity-packages.context";
import { tlomApi } from "../api/tlom-api.client";


export const GoalsContext = React.createContext({
	goals: [],
	occurrences: [],
	ledgerEntries: [],
	currencies: [],
	walletBalances: [],
	stores: [],
	storeItems: [],
	purchases: [],
	addOneshot: (name,description,rewards,date)=>{},
	addRoutine : (name,description,rewards,date) => {},
	completeGoalOccurrence: (occurrenceId) => {},
	skipGoalOccurrence: (occurrenceId) => {},
	postponeGoalOccurrence: (occurrenceId) => {},
	purchaseStoreItem: (storeId, storeItemId) => {},
	lastCompletion: null,
	lastPurchase: null,
	dismissCompletion: () => {}
})

function createPurchaseRequestId() {
	const values = new Uint32Array(4);
	window.crypto.getRandomValues(values);
	return `purchase-${Array.from(values).map(value => value.toString(36)).join("")}`;
}

const GoalsProvider = (props) => {
	const {content, occurrences: serverOccurrences} = useContext(ActivityPackagesContext);
	const [customGoals, setCustomGoals] = useState([]);
	const goals = useMemo(() => content.goals.concat(customGoals), [content.goals, customGoals]);
	const [domainState, setDomainState] = useState({occurrences: [], ledgerEntries: [], purchases: []});
	const [serverWallet, setServerWallet] = useState([]);
	const [serverPurchases, setServerPurchases] = useState([]);
	const {currencies, stores, storeItems} = content;
	let [lastCompletion, setLastCompletion] = useState(null);
	let [lastPurchase, setLastPurchase] = useState(null);

	useEffect(() => {
		setDomainState(currentState => ({...currentState, occurrences: serverOccurrences}));
	}, [serverOccurrences]);

	useEffect(() => {
		tlomApi.wallet().then(wallet => setServerWallet(wallet.balances)).catch(() => {});
		tlomApi.purchases().then(setServerPurchases).catch(() => {});
	}, []);

	let addOneshot =  (name,description,rewards,date) => {
		let goal =  new GoalsBuilder()
			.name(name)
			.description(description)
			.scheduledAt(date)
			.goalType(GoalConstants.ONESHOTS)
			.rewards(Array.isArray(rewards) ? rewards : [])
			.build()
		setCustomGoals(currentGoals => currentGoals.concat(goal));
		setDomainState(currentState => ({
			...currentState,
			occurrences: currentState.occurrences.concat(createGoalOccurrence({goalId: goal.id, occursAt: date}))
		}));
	}


	let addRoutine =  (name,description,rewards,date) => {
		let goal =  new GoalsBuilder()
			.name(name)
			.description(description)
			.scheduledAt(date)
			.goalType(GoalConstants.ROUTINES)
			.rewards(Array.isArray(rewards) ? rewards : [])
			.build()
		setCustomGoals(currentGoals => currentGoals.concat(goal));
		setDomainState(currentState => ({
			...currentState,
			occurrences: currentState.occurrences.concat(createGoalOccurrence({goalId: goal.id, occursAt: date}))
		}));
	}

	let completeGoalOccurrence = (occurrenceId) => {
		if (occurrenceId.includes("::occurrence::")) {
			tlomApi.completeOccurrence(occurrenceId).then(result => {
								setDomainState(currentState => ({...currentState, occurrences: result.journey.occurrences}));
				setServerWallet(result.wallet.balances);
				const occurrence = result.journey.occurrences.find(item => item.id === occurrenceId);
				const goal = goals.find(item => item.id === occurrence?.goalId);
				setLastCompletion(goal ? {goalName: goal.name, rewards: goal.rewards} : null);
			}).catch(() => {});
			return;
		}
		setDomainState(currentState => {
			const result = completeGoalOccurrenceAndAccountRewards({
				goals,
				occurrences: currentState.occurrences,
				ledgerEntries: currentState.ledgerEntries,
				occurrenceId,
				createdAt: new Date().toISOString()
			});
			setLastCompletion(result.completion);
			return {...currentState, occurrences: result.occurrences, ledgerEntries: result.ledgerEntries};
		});
	}

	let skipGoalOccurrence = (occurrenceId) => {
		setDomainState(currentState => ({
			...currentState,
			occurrences: skipGoalOccurrenceInDomain(currentState.occurrences, occurrenceId).occurrences
		}));
	}

	let postponeGoalOccurrence = (occurrenceId) => {
		const remindAt = new Date(Date.now() + 60 * 60 * 1000);
		setDomainState(currentState => ({
			...currentState,
			occurrences: postponeGoalOccurrenceInDomain(currentState.occurrences, occurrenceId, remindAt).occurrences
		}));
	}

	let purchaseStoreItem = async (storeId, storeItemId, requestId = createPurchaseRequestId()) => {
		try {
			const result = await tlomApi.purchase(storeId, storeItemId, requestId);
			setServerWallet(result.wallet.balances);
			const purchases = await tlomApi.purchases();
			setServerPurchases(purchases);
			setLastPurchase({purchase: result.purchase, error: null});
			return result;
		} catch (error) {
			setLastPurchase({purchase: null, error: error.message});
			return null;
		}
	}

	return <GoalsContext.Provider value={{
		goals: goals,
		occurrences: domainState.occurrences,
		ledgerEntries: domainState.ledgerEntries,
		currencies: currencies,
		walletBalances: serverWallet.length > 0 ? serverWallet.map(balance => ({currency: {id: balance.currencyId, name: balance.name, symbol: balance.symbol}, balance: balance.balance})) : getWalletBalances(domainState.ledgerEntries, currencies),
		stores: stores,
		storeItems: storeItems,
		purchases: serverPurchases,
		addOneshot:addOneshot,
		addRoutine:addRoutine,
		completeGoalOccurrence:completeGoalOccurrence,
		skipGoalOccurrence:skipGoalOccurrence,
		postponeGoalOccurrence:postponeGoalOccurrence,
		purchaseStoreItem:purchaseStoreItem,
		lastCompletion:lastCompletion,
		lastPurchase:lastPurchase,
		dismissCompletion:() => setLastCompletion(null),
	}}>
		{props.children}
	</GoalsContext.Provider>
}

export default GoalsProvider; 




