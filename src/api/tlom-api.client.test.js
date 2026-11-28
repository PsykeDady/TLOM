import { getCached, tlomApi } from "./tlom-api.client";

const response = ({status = 200, body = {}, etag = null} = {}) => ({
        status,
        ok: status >= 200 && status < 300,
        json: async () => body,
        headers: {get: name => name === "ETag" ? etag : null}
});

describe("tlomApi", () => {
        afterEach(() => jest.restoreAllMocks());

        it("reuses a cached representation when the server returns 304", async () => {
                const fetchMock = jest.spyOn(global, "fetch")
                        .mockResolvedValueOnce(response({body: {locale: "it"}, etag: "\"1\""}))
                        .mockResolvedValueOnce(response({status: 304}));

                await expect(getCached("/localization/it")).resolves.toEqual({locale: "it"});
                await expect(getCached("/localization/it")).resolves.toEqual({locale: "it"});
                expect(fetchMock.mock.calls[1][1].headers["If-None-Match"]).toBe("\"1\"");
        });

        it("stops waiting for an avatar save when the request stalls", async () => {
                jest.useFakeTimers();
                try {
                        jest.spyOn(global, "fetch").mockImplementation((_, {signal}) => new Promise((resolve, reject) => {
                                signal.addEventListener("abort", () => reject(new Error("aborted")), {once: true});
                        }));
                        const result = expect(tlomApi.updateAvatar({})).rejects.toThrow("aborted");
                        jest.advanceTimersByTime(10000);
                        await result;
                } finally {
                        jest.useRealTimers();
                }
        });

        it("sends installation as intent while preserving Accept headers", async () => {
                const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue(response({body: {packageId: "study-focus"}}));

                await tlomApi.installPackage("study-focus");
                expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/packages/study-focus/install"), expect.objectContaining({
                        method: "POST",
                        headers: expect.objectContaining({Accept: "application/json", "Content-Type": "application/json"})
                }));
        });

        it("sends purchase intent without client-authoritative economic fields", async () => {
                const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue(response({body: {purchase: {id: "purchase-1"}}}));

                await tlomApi.purchase("healthy-store", "pizza", "request-1");
                expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/stores/healthy-store/purchases"), expect.objectContaining({
                        method: "POST",
                        body: JSON.stringify({storeItemId: "pizza", requestId: "request-1"})
                }));
        });

        it("sends party campaign creation without client-authoritative ownership fields", async () => {
                const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue(response({body: {id: "party-campaign-1"}}));

                await tlomApi.createPartyCampaign("party-1", "Sprint");
                expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/parties/party-1/campaigns"), expect.objectContaining({
                        method: "POST",
                        body: JSON.stringify({name: "Sprint"})
                }));
        });

        it("sends party mission creation with name and goals", async () => {
                const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue(response({body: {id: "party-campaign-1"}}));

                await tlomApi.createPartyMission("party-1", "party-campaign-1", "Sprint", [{name: "Goal A", description: "desc"}]);
                expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/parties/party-1/campaigns/party-campaign-1/missions"), expect.objectContaining({
                        method: "POST",
                        body: JSON.stringify({name: "Sprint", goals: [{name: "Goal A", description: "desc"}]})
                }));
        });

        it("completes a shared party occurrence", async () => {
                const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue(response({body: {id: "party-campaign-1"}}));

                await tlomApi.completePartyOccurrence("party-1", "party-campaign-1", "occ-1");
                expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/parties/party-1/campaigns/party-campaign-1/occurrences/occ-1/complete"), expect.objectContaining({
                        method: "POST"
                }));
        });

        it("reads the shared party wallet and store", async () => {
                const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue(response({body: {balances: []}}));

                await tlomApi.partyWallet("party-1");
                await tlomApi.partyStores("party-1");
                expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/parties/party-1/wallet"), expect.objectContaining({
                        headers: expect.objectContaining({Accept: "application/json"})
                }));
                expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/parties/party-1/stores"), expect.objectContaining({
                        headers: expect.objectContaining({Accept: "application/json"})
                }));
        });

        it("sends party purchase intent without client-authoritative prices or balances", async () => {
                const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue(response({body: {purchase: {id: "party-purchase-1"}}}));

                await tlomApi.purchasePartyItem("party-1", "party::store::party-store", "party::store-item::party-snack", "party-request-1");
                expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/parties/party-1/stores/party::store::party-store/purchases"), expect.objectContaining({
                        method: "POST",
                        body: JSON.stringify({storeItemId: "party::store-item::party-snack", requestId: "party-request-1"})
                }));
        });
        it("sends challenge run actions as intent without client-authoritative timing", async () => {                const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue(response({body: {id: "challenge-1"}}));

                await tlomApi.createChallenge("No pizza", 90 * 86400, 100);
                expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/challenges"), expect.objectContaining({
                        method: "POST",
                        body: JSON.stringify({name: "No pizza", checkpointSeconds: 7776000, checkpointRewardXp: 100})
                }));

                await tlomApi.setChallengeCheckpoint("challenge-1", null, 0);
                expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/challenges/challenge-1/checkpoint"), expect.objectContaining({
                        method: "PUT",
                        body: JSON.stringify({checkpointSeconds: null, checkpointRewardXp: 0})
                }));

                await tlomApi.breakChallenge("challenge-1");
                expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/challenges/challenge-1/break"), expect.objectContaining({
                        method: "POST"
                }));

                await tlomApi.claimChallengeCheckpoint("challenge-1");
                expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/challenges/challenge-1/checkpoint/claim"), expect.objectContaining({
                        method: "POST"
                }));
        });

        it("uninstalls a package and resets account or database without client-authoritative payloads", async () => {
                const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue(response({status: 204}));

                await expect(tlomApi.uninstallPackage("healthy-lifestyle")).resolves.toBeNull();
                expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/packages/healthy-lifestyle"), expect.objectContaining({method: "DELETE"}));

                await tlomApi.resetAccount();
                expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/me$/), expect.objectContaining({method: "DELETE"}));

                await tlomApi.resetDatabase();
                expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/dev/database/reset"), expect.objectContaining({method: "POST"}));
        });

        it("surfaces the server error code when a destructive action is refused", async () => {
                jest.spyOn(global, "fetch").mockResolvedValue(response({status: 404, body: {code: "PACKAGE_NOT_INSTALLED"}}));

                await expect(tlomApi.uninstallPackage("healthy-lifestyle")).rejects.toThrow("PACKAGE_NOT_INSTALLED");
        });
});
