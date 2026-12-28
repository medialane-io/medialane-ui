import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { getTokenBySymbol, normalizeAddress } from "@medialane/sdk";
import type { MedialaneClient } from "@medialane/sdk/starknet";
import { createFakeMarketplaceApp } from "../testing/fake-marketplace-app.js";

const replaced: string[] = [];
const router = { replace: (href: string) => replaced.push(href), push: () => {} };
mock.module("next/navigation", () => ({ useRouter: () => router, usePathname: () => "/", useSearchParams: () => new URLSearchParams(), useParams: () => ({}) }));

const { CoinPage } = await import("./coin-page.js");
const { CoinsPage } = await import("./coins-page.js");

const COIN = normalizeAddress("STARKNET", "0xc01");
const STRK = normalizeAddress("STARKNET", getTokenBySymbol("STRK")!.address);
const coin = {
  id: "1", chain: "STARKNET", contractAddress: COIN, standard: "ERC20", service: "creator-coin", name: "Aurora", symbol: "AUR", decimals: 18,
  totalSupply: (1_000_000n * 10n ** 18n).toString(), description: "A coin for the northern lights.", image: null, creator: "0xabc", isLaunched: true,
  startBlock: "1", isHidden: false, createdAt: "", updatedAt: "",
};

let coinReads = 0;
let readCoin: () => Promise<unknown>;
let prices: Record<string, { usdc: number }>;
const listed: unknown[] = [];

function open(ui: React.ReactElement, walletAddress: string | null = null) {
  const client = {
    api: {
      coins: {
        get: async () => { coinReads++; return readCoin(); },
        prices: async () => prices,
        list: async (query: unknown) => { listed.push(query); return { data: [coin], meta: { counts: { "creator-coin": 1 } } }; },
      },
      chainReads: { coinGuarantees: async () => null },
      creators: { profile: async () => null },
      rewards: { config: async () => null },
    },
  } as unknown as MedialaneClient;
  const { Wrapper } = createFakeMarketplaceApp({ getClient: () => client, walletAddress });
  return render(ui, { wrapper: Wrapper });
}

beforeEach(() => {
  coinReads = 0;
  replaced.length = 0;
  listed.length = 0;
  readCoin = async () => coin;
  prices = { [COIN]: { usdc: 0.5 }, [STRK]: { usdc: 0.25 } };
});
afterEach(() => cleanup());

test("a coin shows its price, dollar value, supply and market cap from a single coin request", async () => {
  const view = open(<CoinPage address={COIN} />);
  await waitFor(() => expect(view.getByRole("heading", { name: "Aurora" })).toBeTruthy());
  await waitFor(() => expect(view.getByText("STRK / AUR")).toBeTruthy());
  expect(view.getByText("≈ $0.5")).toBeTruthy();
  expect(view.getByText("1M")).toBeTruthy();
  expect(view.getByText("$500,000.00")).toBeTruthy();
  expect(view.getByText("A coin for the northern lights.")).toBeTruthy();
  expect(coinReads).toBe(1);
});

test("an address that is not a coin opens as a collection", async () => {
  readCoin = async () => { throw Object.assign(new Error("Not found"), { status: 404 }); };
  open(<CoinPage address={COIN} />);
  await waitFor(() => expect(replaced).toEqual([`/collections/starknet/${COIN}`]));
});

test("a failed request stays on the page and can be retried", async () => {
  const originalError = console.error;
  console.error = () => {};
  readCoin = async () => { throw new Error("Failed to fetch"); };
  const view = open(<CoinPage address={COIN} />);
  const retry = await waitFor(() => view.getByRole("button", { name: "Try again" }));
  expect(replaced).toEqual([]);
  readCoin = async () => coin;
  fireEvent.click(retry);
  await waitFor(() => expect(view.getByRole("heading", { name: "Aurora" })).toBeTruthy());
  console.error = originalError;
});

test("only the wallet that created the coin sees its settings", async () => {
  const page = <CoinPage address={COIN} settingsHref={(address) => `/portfolio/coins/${address}/settings`} />;
  const creator = open(page, "0x0abc");
  const link = await waitFor(() => creator.getByText("Manage coin"));
  expect(link.closest("a")?.getAttribute("href")).toBe(`/portfolio/coins/${COIN}/settings`);
  cleanup();
  const visitor = open(page, "0xdef");
  await waitFor(() => expect(visitor.getByRole("heading", { name: "Aurora" })).toBeTruthy());
  expect(visitor.queryByText("Manage coin")).toBeNull();
});

test("the app's own actions receive the coin and its price", async () => {
  const view = open(<CoinPage address={COIN} actions={(c, price) => <p>{`${c.symbol} in ${price?.quoteSymbol ?? "nothing"}`}</p>} />);
  await waitFor(() => expect(view.getByText("AUR in STRK")).toBeTruthy());
});

test("the coins page loads its own list and links each coin to its page", async () => {
  const view = open(<CoinsPage />);
  const row = await waitFor(() => view.getByText("Aurora"));
  expect(row.closest("a")?.getAttribute("href")).toBe(`/coins/starknet/${COIN}`);
  expect(listed[0]).toEqual({ page: 1, limit: 24, service: undefined, sort: "recent", creator: undefined });
});
