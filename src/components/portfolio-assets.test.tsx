import { expect, test, mock, afterEach } from "bun:test";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import type { ApiToken } from "@medialane/sdk";
import type { MedialaneClient } from "@medialane/sdk/starknet";
import type { MedialaneApp } from "./medialane-app.js";

mock.module("next/image", () => ({ default: ({ alt }: { alt?: string }) => <span data-alt={alt} /> }));
mock.module("next/navigation", () => ({ useRouter: () => ({ push: () => {}, replace: () => {} }), usePathname: () => "/portfolio/assets", useSearchParams: () => new URLSearchParams() }));

const { PortfolioAssets } = await import("./portfolio-assets.js");
const { MedialaneAppProvider } = await import("./medialane-app.js");

afterEach(() => cleanup());

const ME = "0x00000000000000000000000000000000000000000000000000000000000000aa";
const token = (id: string, listed: boolean) => ({
  chain: "STARKNET", contractAddress: "0xc1", tokenId: id, owner: ME, standard: "ERC721",
  metadata: { name: `Piece ${id}`, image: null },
  activeOrders: listed ? [{ orderHash: `o${id}`, offer: { itemType: "ERC721" }, price: { formatted: "10", currency: "STRK" } }] : [],
}) as unknown as ApiToken;

const originOf = (t: ApiToken) => ({
  family: "ip-nft", standard: "ERC721", creator: "0x" + "b".repeat(64), createdAt: null,
  collection: { address: t.contractAddress, name: "Kittens", symbol: "KIT" }, soulbound: false, window: null, license: null,
});

function renderGrid(tokens: ApiToken[]) {
  const client = { api: {
    tokens: { ownedBy: async () => ({ data: tokens, meta: { total: tokens.length } }) },
    chainReads: { assetOrigins: async (ids: { tokenId: string }[]) => ids.map((id) => originOf(tokens.find((t) => t.tokenId === id.tokenId)!)) },
    creators: { findProfile: async () => null },
  } } as unknown as MedialaneClient;
  const app = { getClient: () => client, getSigner: () => { throw new Error("unused"); }, walletAddress: ME, onRequireWallet: () => {} } as MedialaneApp;
  const view = render(<SWRConfig value={{ provider: () => new Map() }}><MedialaneAppProvider value={app}><PortfolioAssets address={ME} /></MedialaneAppProvider></SWRConfig>);
  return { view };
}

test("owned assets render as cards with nothing to tap but the card", async () => {
  const { view } = renderGrid([token("1", false), token("2", true)]);
  await waitFor(() => expect(view.getByText("Piece 1")).toBeTruthy());
  expect(view.getByText("Piece 2")).toBeTruthy();
  expect(view.container.querySelectorAll("button").length).toBe(0);
  expect(view.container.querySelectorAll("a").length).toBe(2);
});

test("no owned assets shows the empty state", async () => {
  const { view } = renderGrid([]);
  await waitFor(() => expect(view.getByText("No assets yet")).toBeTruthy());
});

function portfolioWithCache(owned: { tokens: ApiToken[] }) {
  const cache = new Map();
  const client = { api: { chainReads: { assetOrigins: async () => { throw new Error("origin reads down"); } }, tokens: { ownedBy: async (_a: string, { page, limit }: { page: number; limit: number }) => ({ data: owned.tokens.slice((page - 1) * limit, page * limit), meta: { total: owned.tokens.length } }) } } } as unknown as MedialaneClient;
  const app = { getClient: () => client, getSigner: () => { throw new Error("unused"); }, walletAddress: ME, onRequireWallet: () => {} } as MedialaneApp;
  return () => render(<SWRConfig value={{ provider: () => cache, dedupingInterval: 0 }}><MedialaneAppProvider value={app}><PortfolioAssets address={ME} /></MedialaneAppProvider></SWRConfig>);
}

test("scrolling after coming back to the portfolio keeps the first assets", async () => {
  const RealObserver = globalThis.IntersectionObserver;
  let scrolled = false;
  const observers = new Set<() => void>();
  globalThis.IntersectionObserver = class {
    private notify: () => void;
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) { this.notify = () => callback([{ isIntersecting: true }]); }
    observe(el: Element) {
      if (!el.hasAttribute("aria-hidden")) return;
      observers.add(this.notify);
      if (scrolled) this.notify();
    }
    unobserve() {}
    disconnect() { observers.delete(this.notify); }
  } as unknown as typeof IntersectionObserver;
  try {
    const open = portfolioWithCache({ tokens: Array.from({ length: 26 }, (_, i) => token(String(26 - i), false)) });
    const first = open();
    await waitFor(() => expect(first.getByText("Piece 26")).toBeTruthy());
    first.unmount();

    const view = open();
    await waitFor(() => expect(view.getByText("Piece 26")).toBeTruthy());
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
    expect(view.queryByText("Piece 1")).toBeNull();
    scrolled = true;
    act(() => [...observers].forEach((notify) => notify()));
    await waitFor(() => expect(view.getByText("Piece 1")).toBeTruthy());
    expect(view.getAllByText(/^Piece \d+$/).length).toBe(26);
  } finally {
    globalThis.IntersectionObserver = RealObserver;
  }
});

test("coming back to the portfolio shows an asset created in between, even when origin reads fail", async () => {
  const owned = { tokens: [token("1", false)] };
  const open = portfolioWithCache(owned);
  const first = open();
  await waitFor(() => expect(first.getByText("Piece 1")).toBeTruthy());
  first.unmount();
  owned.tokens = [token("2", false), token("1", false)];
  const view = open();
  await waitFor(() => expect(view.getByText("Piece 2")).toBeTruthy());
});

const rich = (id: string, name: string, service: string | null = null) => ({
  ...token(id, false), service, metadata: { name, image: "ipfs://img" + id, description: `About ${name}` },
}) as unknown as ApiToken;

const layout = (view: { container: HTMLElement }) => view.container.querySelector("[data-portfolio-layout]")?.getAttribute("data-portfolio-layout");

test("a few assets show in the large grid", async () => {
  const { view } = renderGrid([rich("1", "Piece 1"), rich("2", "Piece 2")]);
  await waitFor(() => expect(view.getAllByText(/Created by/).length).toBe(2));
  expect(layout(view)).toBe("large");
});

test("many assets show in the dense grid with no search, filters or sort", async () => {
  const { view } = renderGrid(five());
  await waitFor(() => expect(view.getAllByText(/^(Piece \d|Concert|Another|Banner)$/).length).toBe(5));
  expect(layout(view)).toBe("dense");
  expect(view.queryByRole("textbox")).toBeNull();
  expect(view.queryByRole("combobox")).toBeNull();
  expect(view.container.querySelectorAll("button, input, select").length).toBe(0);
});

const five = () => [
  rich("1", "Piece 1"), rich("2", "Piece 2"), rich("3", "Concert", "ip-tickets"),
  rich("4", "Another", "ip-tickets"), rich("5", "Banner"),
];
