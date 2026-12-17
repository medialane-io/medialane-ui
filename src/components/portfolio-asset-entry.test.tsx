import { afterEach, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import type { ApiToken } from "@medialane/sdk";
import type { AssetOrigin, MedialaneClient } from "@medialane/sdk/starknet";
import type { MedialaneApp } from "./medialane-app.js";

mock.module("next/image", () => ({ default: ({ alt, className }: { alt?: string; className?: string }) => <span data-alt={alt} className={className} /> }));

const { PortfolioAssetEntry } = await import("./portfolio-asset-entry.js");
const { MedialaneAppProvider } = await import("./medialane-app.js");

afterEach(() => cleanup());

const pad = (h: string) => "0x" + BigInt(h).toString(16).padStart(64, "0");
const ME = pad("0xaa");
const ISSUER = pad("0xa11ce");
const BOB = pad("0xb0b");
const SEC = (y: number, m: number, d: number) => Date.UTC(y, m, d, 12) / 1000;

const token = (over: Record<string, unknown> = {}) =>
  ({
    chain: "STARKNET", contractAddress: "0xc1", tokenId: "7", owner: ME, standard: "ERC721", service: null, balances: null,
    metadata: { name: "Loop", image: null, description: "A short loop recorded at dawn.", licenseType: null, commercialUse: null, ipType: null },
    activeOrders: [], ...over,
  }) as unknown as ApiToken;

const origin = (over: Partial<AssetOrigin> = {}): AssetOrigin => ({
  family: "ip-nft", standard: "ERC721", creator: ISSUER, createdAt: SEC(2026, 11, 12),
  collection: { address: pad("0xc1"), name: "Kittens", symbol: "KIT" }, soulbound: false, window: null, license: null, ...over,
});

interface Setup { origin?: AssetOrigin | null; gated?: { title: string; url: string } | null; featured?: boolean }

function show(t: ApiToken, setup: Setup = {}) {
  const calls: string[] = [];
  const client = { api: {
    creators: { findProfile: async (a: string) => (a === ISSUER ? { name: "Aura Farm" } : a === BOB ? { name: "Bob" } : null) },
    collections: {
      findProfile: async () => ({ hasGatedContent: !!setup.gated, gatedContentTitle: setup.gated?.title ?? null }),
      findGatedContent: async () => (setup.gated ? { title: setup.gated.title, url: setup.gated.url, type: "LINK" } : null),
    },
  } } as unknown as MedialaneClient;
  const app = { getClient: () => client, getSigner: () => { throw new Error("unused"); }, walletAddress: ME, signedIn: true, onRequireWallet: () => {} } as MedialaneApp;
  const actions = { list: (x: ApiToken) => calls.push(`list ${x.tokenId}`), transfer: (x: ApiToken) => calls.push(`send ${x.tokenId}`), cancel: (x: ApiToken) => calls.push(`cancel ${x.tokenId}`) };
  const view = render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MedialaneAppProvider value={app}>
        <PortfolioAssetEntry token={t} holder={ME} origin={setup.origin === undefined ? origin() : setup.origin} actions={actions} featured={setup.featured} />
      </MedialaneAppProvider>
    </SWRConfig>,
  );
  return { view, calls };
}

const fact = (view: { container: HTMLElement }, label: string) =>
  Array.from(view.container.querySelectorAll("dt")).find((dt) => dt.textContent === label)?.nextElementSibling?.textContent ?? null;
const buttons = (view: { container: HTMLElement }) => Array.from(view.container.querySelectorAll("button")).map((b) => b.getAttribute("aria-label") || b.textContent);
const collectionLink = (view: { container: HTMLElement }) => Array.from(view.container.querySelectorAll("a")).find((a) => a.getAttribute("href")?.includes("/collections/"));

test("an asset shows its name linking to the asset, its description and its facts", async () => {
  const { view } = show(token());
  await waitFor(() => expect(fact(view, "Created by")).toBe("Aura Farm"));
  expect(view.getByRole("heading", { name: "Loop" }).querySelector("a")?.getAttribute("href")).toContain("/asset/");
  expect(view.getByText("A short loop recorded at dawn.")).toBeTruthy();
  expect(collectionLink(view)?.textContent).toContain("Kittens");
});

test("the media is square and fills its frame, as everywhere but the asset page", () => {
  const { view } = show(token({ metadata: { name: "Loop", image: "https://example.com/loop.png", description: null, licenseType: null, commercialUse: null, ipType: null } }));
  const frame = view.getByLabelText("Loop");
  expect(frame.className).toContain("aspect-square");
  expect(frame.innerHTML).toContain("object-cover");
  expect(frame.innerHTML).not.toContain("object-contain");
});

test("several assets are cards; the only asset sits beside its details", () => {
  const card = show(token()).view.container.querySelector("article")!.className;
  cleanup();
  const featured = show(token(), { featured: true }).view.container.querySelector("article")!.className;
  expect(card).toContain("rounded-2xl");
  expect(featured).toContain("md:grid-cols-2");
  expect(featured).not.toContain("bg-card");
});

test("the asset's type shows as the brand pill, linking to its category", () => {
  const { view } = show(token({ metadata: { name: "Loop", image: null, description: null, licenseType: null, commercialUse: null, ipType: "Photography" } }));
  expect(view.getByText("Photography").closest("a")?.getAttribute("href")).toBe("/photography");
});

test("an asset the holder created shows when, not by whom", async () => {
  const { view } = show(token(), { origin: origin({ creator: ME }) });
  await waitFor(() => expect(fact(view, "Created")).toBe("Dec 12, 2026"));
  expect(fact(view, "Created by")).toBeNull();
});

test("a received certificate names the issuer and can only be shared", async () => {
  const { view } = show(token({ service: "certificate-emission" }), { origin: origin({ family: "pop", soulbound: true }) });
  await waitFor(() => expect(fact(view, "Issued by")).toBe("Aura Farm"));
  expect(view.getByText("Certificate")).toBeTruthy();
  expect(view.getByText("Soulbound")).toBeTruthy();
  expect(fact(view, "Created")).toBe("Dec 12, 2026");
  expect(view.getByText("Bound to this account. It can't be sent or sold.")).toBeTruthy();
  expect(buttons(view)).toEqual(["Share"]);
});

test("a ticket shows when the event starts and ends", async () => {
  const { view } = show(token({ service: "ip-tickets", standard: "ERC1155" }), { origin: origin({ family: "ticket", window: { start: SEC(2027, 0, 9), end: SEC(2027, 0, 10) } }) });
  await waitFor(() => expect(fact(view, "Organized by")).toBe("Aura Farm"));
  expect(fact(view, "Event")).toContain("Jan 9, 2027");
  expect(fact(view, "Ends")).toContain("Jan 10, 2027");
});

test("a ticket ending on its start day shows only the end time", async () => {
  const { view } = show(token({ service: "ip-tickets", standard: "ERC1155" }), { origin: origin({ family: "ticket", window: { start: Date.UTC(2027, 0, 9, 18) / 1000, end: Date.UTC(2027, 0, 9, 22) / 1000 } }) });
  await waitFor(() => expect(fact(view, "Ends")).not.toBeNull());
  expect(fact(view, "Ends")).not.toContain("Jan");
});

test("a membership shows how long it is valid", async () => {
  const { view } = show(token({ service: "ip-club" }), { origin: origin({ family: "membership", window: { start: null, end: SEC(2027, 5, 30) } }) });
  await waitFor(() => expect(fact(view, "Valid until")).toBe("Jun 30, 2027"));
});

test("a license shows when it expires", async () => {
  const { view } = show(token(), { origin: origin({ family: "license", license: { asset: { contract: "0xc2", tokenId: "1" }, expiresAt: SEC(2027, 2, 1), transferable: false } }) });
  await waitFor(() => expect(fact(view, "Expires")).toBe("Mar 1, 2027"));
  expect(fact(view, "Licensed by")).toBe("Aura Farm");
});

test("an edition held more than once shows the quantity", async () => {
  const { view } = show(token({ standard: "ERC1155", balances: [{ owner: ME, amount: "3" }, { owner: ISSUER, amount: "9" }] }));
  await waitFor(() => expect(fact(view, "Quantity")).toBe("3"));
});

test("the asset's license terms show", async () => {
  const attributes = [{ trait_type: "Commercial Use", value: "No" }, { trait_type: "Derivatives", value: "Not allowed" }, { trait_type: "AI Policy", value: "Not allowed" }];
  const { view } = show(token({ metadata: { name: "Loop", image: null, description: null, attributes, licenseType: "CC BY-NC", commercialUse: false, ipType: null } }));
  await waitFor(() => expect(view.container.textContent).toContain("No remixing"));
  expect(view.container.textContent).toContain("No AI training");
  expect(view.getByText("CC BY-NC")).toBeTruthy();
});

test("an asset without license terms says so", async () => {
  const { view } = show(token());
  await waitFor(() => expect(view.getByText("No license terms set")).toBeTruthy());
});

test("the asset's metadata details show, license traits apart", async () => {
  const attributes = [{ trait_type: "Location", value: "Rio" }, { trait_type: "Year", value: 2026 }, { trait_type: "Commercial Use", value: "No" }, { trait_type: "Creator", value: ME }, { trait_type: "Wallet", value: ISSUER }];
  const { view } = show(token({ metadata: { name: "Loop", image: null, description: null, attributes, licenseType: null, commercialUse: null, ipType: null } }));
  await waitFor(() => expect(view.getByText("Rio")).toBeTruthy());
  expect(view.getByText("2026")).toBeTruthy();
  const details = Array.from(view.container.querySelectorAll("ul li")).map((li) => li.textContent);
  expect(details).toEqual(["Location Rio", "Year 2026"]);
});

test("the collection links to its page", async () => {
  const { view } = show(token());
  await waitFor(() => expect(collectionLink(view)?.textContent).toContain("Kittens"));
  expect(fact(view, "Collection")).toBeNull();
});

test("a tradable asset can be sold, sent and shared from its buttons", async () => {
  const { view, calls } = show(token());
  await waitFor(() => expect(buttons(view)).toEqual(["Sell", "Send", "Share"]));
  fireEvent.click(view.getByText("Send"));
  fireEvent.click(view.getByText("Sell"));
  expect(calls).toEqual(["send 7", "list 7"]);
});

test("a listed asset shows its price and offers Cancel listing", async () => {
  const { view, calls } = show(token({ activeOrders: [{ orderHash: "o1", offer: { itemType: "ERC721" }, price: { formatted: "12", currency: "USDC" } }] }));
  await waitFor(() => expect(fact(view, "Listed for")).toBe("12.00 USDC"));
  expect(buttons(view)).toEqual(["Cancel listing", "Send", "Share"]);
  fireEvent.click(view.getByText("Cancel listing"));
  expect(calls).toEqual(["cancel 7"]);
});

test("holder content of the collection opens from the asset", async () => {
  const { view } = show(token(), { gated: { title: "Behind the scenes", url: "https://example.com/bts" } });
  await waitFor(() => expect(view.getByText("Behind the scenes")).toBeTruthy());
  const link = view.getByText("Behind the scenes").closest("a");
  expect(link?.getAttribute("href")).toBe("https://example.com/bts");
  expect(link?.getAttribute("target")).toBe("_blank");
});

test("an archived asset says so and has no actions", async () => {
  const { view } = show(token({ isArchived: true }));
  await waitFor(() => expect(view.getByText("Archived")).toBeTruthy());
  expect(buttons(view)).toEqual([]);
});

test("nothing appears only on hover", () => {
  const { view } = show(token());
  expect(view.container.innerHTML).not.toMatch(/group-hover|opacity-0/);
});
