import { XP_CURRENCY_ID, isExperienceCurrency, splitWalletBalances } from "./wallet.service";

const coins = {id: "tlom::currency::coins", symbol: "£", name: "Coins"};

describe("wallet projection", () => {
	it("recognizes the experience currency", () => {
		expect(isExperienceCurrency(XP_CURRENCY_ID)).toBe(true);
		expect(isExperienceCurrency("tlom::currency::coins")).toBe(false);
		expect(isExperienceCurrency(undefined)).toBe(false);
	});

	it("separates coins from the experience balance", () => {
		const result = splitWalletBalances([
			{currency: coins, balance: 12},
			{currency: {id: XP_CURRENCY_ID, symbol: "XP", name: "Experience"}, balance: 40}
		]);

		expect(result.experienceBalance).toBe(40);
		expect(result.coins).toHaveLength(1);
		expect(result.coins[0].balance).toBe(12);
	});

	it("defaults to zero experience when the player has none", () => {
		expect(splitWalletBalances([]).experienceBalance).toBe(0);
		expect(splitWalletBalances().experienceBalance).toBe(0);
		expect(splitWalletBalances().coins).toEqual([]);
	});
});
