export const XP_CURRENCY_ID = "tlom::currency::xp";

export function isExperienceCurrency(currencyId) {
	return currencyId === XP_CURRENCY_ID;
}

export function splitWalletBalances(walletBalances = []) {
	const coins = walletBalances.filter(item => !isExperienceCurrency(item.currency?.id));
	const experience = walletBalances.find(item => isExperienceCurrency(item.currency?.id));
	return {coins, experienceBalance: experience?.balance ?? 0};
}
