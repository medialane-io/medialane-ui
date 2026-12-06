import { afterEach, expect, test } from "bun:test";
import {
  NEAR_INTENTS_STARKNET_COINS,
  NearIntentsStarknetError,
  fetchNearIntentsStarknetStatus,
  normalizeCoinAmount,
  requestNearIntentsStarknetQuote,
} from "./near-intents-starknet.js";

const API = "/api/near-intents/starknet";
const ADDRESS = "0x36a8000000000000000000000000000000000020d2";
const REFUND = "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045";
const request = { coin: "usdc-base", amount: "50", address: ADDRESS, refundTo: REFUND, preview: true } as const;

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const answer = (status: number, body: unknown) => {
  const calls: { url: string; init?: RequestInit }[] = [];
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  return calls;
};

test("offers USDC, USDT, ETH and BTC on their networks", () => {
  expect(NEAR_INTENTS_STARKNET_COINS.map((coin) => `${coin.symbol} ${coin.network}`)).toEqual([
    "USDC Base", "USDC Arbitrum", "USDC Ethereum", "USDT Ethereum", "ETH Base", "ETH Ethereum", "BTC Bitcoin",
  ]);
});

test("a comma is a decimal point", () => {
  expect(normalizeCoinAmount("0,5")).toBe("0.5");
  expect(normalizeCoinAmount("$ 12.50")).toBe("12.50");
  expect(normalizeCoinAmount("1.2.3")).toBe("1.23");
});

test("asks the app's server for the price", async () => {
  const quote = { amountIn: "50", strk: "768.67", usd: "49.92" };
  const calls = answer(200, quote);
  expect(await requestNearIntentsStarknetQuote(API, request)).toEqual(quote);
  expect(calls[0]!.url).toBe(`${API}/quote`);
  expect(calls[0]!.init?.method).toBe("POST");
  expect(JSON.parse(String(calls[0]!.init?.body))).toEqual(request);
});

test("says what is wrong with a request", async () => {
  answer(400, { problem: "amount-too-low", minimum: "0.15" });
  const error = await requestNearIntentsStarknetQuote(API, request).catch((e) => e);
  expect(error).toBeInstanceOf(NearIntentsStarknetError);
  expect(error.problem).toBe("amount-too-low");
  expect(error.minimum).toBe("0.15");
});

test("an answer it can't read is unavailable", async () => {
  globalThis.fetch = (async () => new Response("<html>", { status: 502 })) as unknown as typeof fetch;
  const error = await requestNearIntentsStarknetQuote(API, request).catch((e) => e);
  expect(error.problem).toBe("unavailable");
});

test("reads the status of a deposit address", async () => {
  const calls = answer(200, { status: "converting" });
  expect(await fetchNearIntentsStarknetStatus(API, "0xabc")).toBe("converting");
  expect(calls[0]!.url).toBe(`${API}/status?depositAddress=0xabc`);
});

test("a failed status check throws, so the last status stays", async () => {
  answer(502, {});
  await expect(fetchNearIntentsStarknetStatus(API, "0xabc")).rejects.toBeInstanceOf(NearIntentsStarknetError);
});
