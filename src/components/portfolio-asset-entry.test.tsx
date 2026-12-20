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

interface Setup { origin?: AssetOrigin | null; gated?: { title: string; url: string } | null }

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
  const actions = {
    list: (x: ApiToken) => calls.push(`list ${x.tokenId}`),
    transfer: (x: ApiToken) => calls.push(`transfer ${x.tokenId}`),
    cancel: (x: ApiToken, order?: { orderHash: string }) => calls.push(`cancel ${x.tokenId} ${order?.orderHash}`),
    archive: (x: ApiToken) => calls.push(`archive ${x.tokenId}`),
  };
  const view = render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MedialaneAppProvider value={app}>
        <PortfolioAssetEntry token={t} holder={ME} origin={setup.origin === undefined ? origin() : setup.origin} actions={actions} />
      </MedialaneAppProvider>
    </SWRConfig>,
  );
  return { view, calls };
}

const fact = (view: { container: HTMLElement }, label: string) =>
  Array.from(view.container.querySelectorAll("dt")).find((dt) => dt.textContent === label)?.nextElementSibling?.textContent ?? null;
const buttons = (view: { container: HTMLElement }) => Array.from(view.container.querySelectorAll("button")).map((b) => b.getAttribute("aria-label") || b.textContent);
const collectionLink = (view: { container: HTMLElement }) => Array.from(view.container.querySelectorAll("a")).find((a) => a.getAttribute("href")?.includes("/collections/"));

test("an asset shows its name linking to the asset, and its facts", async () => {
  const { view } = show(token());
  await waitFor(() => expect(fact(view, "Created by")).toBe("Aura Farm"));
  expect(view.getByRole("heading", { name: "Loop" }).querySelector("a")?.getAttribute("href")).toContain("/asset/");
  expect(fact(view, "Created")).toBe("Dec 12, 2026");
});

test("on wide screens the media sits beside the facts, with the actions across the bottom", () => {
  const { view } = show(token());
  const top = view.getByLabelText("Loop").parentElement!;
  expect(top.className).toContain("sm:grid-cols-[minmax(0,44%)_minmax(0,1fr)]");
  expect(view.container.querySelector("footer")?.textContent).toContain("Transfer");
});

test("the media is square and fills its frame, as everywhere but the asset page", () => {
  const { view } = show(token({ metadata: { name: "Loop", image: "https://example.com/loop.png", description: null, licenseType: null, commercialUse: null, ipType: null } }));
  const frame = view.getByLabelText("Loop");
  expect(frame.className).toContain("aspect-square");
  expect(frame.innerHTML).toContain("object-cover");
  expect(frame.innerHTML).not.toContain("object-contain");
});

test("the media fills its column: the card's width on phones, its side from sm", () => {
  const { view } = show(token());
  const frame = view.getByLabelText("Loop");
  expect(frame.className).toContain("w-full");
  expect(frame.className).toContain("rounded-2xl");
});

test("the asset's type is a pill above its name, not one of its facts", () => {
  const { view } = show(token({ metadata: { name: "Loop", image: null, description: null, licenseType: null, commercialUse: null, ipType: "Photography" } }));
  expect(fact(view, "Type")).toBeNull();
  expect(view.getByText("Photography").className).toContain("pill");
  expect(view.container.innerHTML).not.toContain("text-brand-orange");
});

test("an asset the holder created shows when, not by whom", async () => {
  const { view } = show(token(), { origin: origin({ creator: ME }) });
  await waitFor(() => expect(fact(view, "Created")).toBe("Dec 12, 2026"));
  expect(fact(view, "Created by")).toBeNull();
});

const rights = (view: { container: HTMLElement }) => view.container.querySelector("[data-rights]");
const terms = (view: { container: HTMLElement }) => Array.from(view.container.querySelectorAll("[data-term]")).map((li) => [li.textContent, li.getAttribute("data-term")]);
const look = (view: { container: HTMLElement }) => view.container.querySelector("article")?.getAttribute("data-look") ?? null;
const SHARE_ALIKE = [{ trait_type: "Commercial Use", value: "Yes" }, { trait_type: "Derivatives", value: "Share-Alike" }];

test("a received certificate reads as a certificate: its kind on top, issuer and date on signature lines beside the soulbound stamp, and can only be removed; sharing is on its page", async () => {
  const { view } = show(token({ service: "certificate-emission" }), { origin: origin({ family: "pop", soulbound: true }) });
  await waitFor(() => expect(fact(view, "Issued by")).toBe("Aura Farm"));
  expect(look(view)).toBe("certificate");
  expect(view.getByText("Certificate")).toBeTruthy();
  expect(fact(view, "Type")).toBeNull();
  expect(fact(view, "Issued")).toBe("Dec 12, 2026");
  expect(fact(view, "Created")).toBeNull();
  expect(fact(view, "Collection")).toBeNull();
  expect(view.getByText("Kittens")).toBeTruthy();
  expect(view.getByText("Immutable asset")).toBeTruthy();
  expect(view.container.textContent).toContain("A soulbound certificate is permanent on the account it was issued");
  expect(view.container.textContent).toContain("Soulbound • Permanent •");
  expect(view.getByText("No. 7")).toBeTruthy();
  expect(view.getByLabelText("Loop").className).toContain("aspect-square");
  expect(buttons(view)).toEqual(["Remove from my account"]);
});

test("a POP item is labelled with the asset's own type, and with nothing when it names none", () => {
  const typed = show(token({ metadata: { name: "Loop", image: null, description: null, attributes: [], ipType: "Audio" } }), { origin: origin({ family: "pop", soulbound: true }) });
  expect(look(typed.view)).toBe("certificate");
  expect(typed.view.getByText("Audio")).toBeTruthy();
  typed.view.unmount();
  const untyped = show(token({ metadata: { name: "Loop", image: null, description: null, attributes: [], ipType: null } }), { origin: origin({ family: "pop", soulbound: true }) });
  expect(look(untyped.view)).toBe("certificate");
  expect(untyped.view.queryByText("Credential")).toBeNull();
});

test("a certificate shows no license, even when its metadata carries one", () => {
  const { view } = show(token({ metadata: { name: "Loop", image: null, description: null, attributes: SHARE_ALIKE, licenseType: "CC BY-SA", commercialUse: true, ipType: null } }), { origin: origin({ family: "pop", soulbound: true }) });
  expect(rights(view)).toBeNull();
  expect(view.container.textContent).not.toContain("Use with credit");
});

test("a ticket reads as a ticket: its fields, a perforated stub with the event date and how many are held", async () => {
  const { view } = show(token({ service: "ip-tickets", standard: "ERC1155", balances: [{ owner: ME, amount: "2" }] }), { origin: origin({ family: "ticket", window: { start: SEC(2027, 0, 9), end: SEC(2027, 0, 10) } }) });
  await waitFor(() => expect(fact(view, "Organized by")).toBe("Aura Farm"));
  expect(look(view)).toBe("ticket");
  expect(fact(view, "Event")).toContain("Jan 9, 2027");
  expect(fact(view, "Ends")).toContain("Jan 10, 2027");
  expect(fact(view, "Quantity")).toBeNull();
  const stub = view.container.querySelector("[data-stub]")!;
  expect(stub.textContent).toContain("Jan");
  expect(stub.textContent).toContain("09");
  expect(stub.textContent).toContain("Tickets2");
  expect(view.container.querySelector(".ml-ticket-perforation")).not.toBeNull();
});

test("a ticket says where its event stands", () => {
  const hour = 3600;
  const now = Math.floor(Date.now() / 1000);
  const at = (start: number, end: number) => show(token({ service: "ip-tickets", standard: "ERC1155" }), { origin: origin({ family: "ticket", window: { start, end } }) }).view;
  expect(at(now + 24 * hour, now + 26 * hour).getByText("Upcoming")).toBeTruthy();
  cleanup();
  expect(at(now - hour, now + hour).getByText("Happening now")).toBeTruthy();
  cleanup();
  expect(at(now - 26 * hour, now - 24 * hour).getByText("Ended")).toBeTruthy();
});

test("a ticket shows no license, even when its metadata carries one", () => {
  const { view } = show(token({ service: "ip-tickets", standard: "ERC1155", metadata: { name: "Loop", image: null, description: null, attributes: SHARE_ALIKE, licenseType: "CC BY-SA", commercialUse: true, ipType: null } }), { origin: origin({ family: "ticket" }) });
  expect(rights(view)).toBeNull();
  expect(view.container.textContent).not.toContain("Use with credit");
});

test("other assets keep the media-beside-facts card", () => {
  const { view } = show(token());
  expect(look(view)).toBeNull();
  expect(rights(view)).not.toBeNull();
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


test("the license shows by name, its terms in plain words", () => {
  const attributes = [{ trait_type: "Commercial Use", value: "No" }, { trait_type: "Derivatives", value: "Not Allowed" }, { trait_type: "AI Policy", value: "Not Allowed" }, { trait_type: "Territory", value: "Worldwide" }];
  const { view } = show(token({ metadata: { name: "Loop", image: null, description: null, attributes, licenseType: "CC BY-NC", commercialUse: false, ipType: null } }));
  expect(rights(view)?.querySelector("p")?.textContent).toBe("Creative Commons Attribution-NonCommercial (CC BY-NC)");
  expect(view.container.textContent).not.toContain("Free for non-commercial use with attribution.");
  expect(terms(view)).toEqual([["No commercial use", "no"], ["No remixing", "no"], ["No AI training", "no"], ["Worldwide", "place"]]);
});

test("allowed terms read as allowed, share-alike as remix under the same license", () => {
  const attributes = [{ trait_type: "Commercial Use", value: "Yes" }, { trait_type: "Derivatives", value: "Share-Alike" }, { trait_type: "AI Policy", value: "Allowed" }];
  const { view } = show(token({ metadata: { name: "Loop", image: null, description: null, attributes, licenseType: "CC BY-SA", commercialUse: true, ipType: null } }));
  expect(rights(view)?.querySelector("p")?.textContent).toBe("Creative Commons Attribution-ShareAlike (CC BY-SA)");
  expect(terms(view)).toEqual([["Commercial use", "yes"], ["Remix with same license", "yes"], ["AI training", "yes"]]);
});

test("a license the platform doesn't name shows as written", () => {
  const { view } = show(token({ metadata: { name: "Loop", image: null, description: null, licenseType: "Studio terms v2", commercialUse: null, ipType: null } }));
  expect(rights(view)?.textContent).toContain("Studio terms v2");
});

test("an asset without license terms says so", () => {
  const { view } = show(token());
  expect(rights(view)?.textContent).toContain("No license terms set");
  expect(terms(view)).toEqual([]);
});

test("the asset's metadata details show, license traits apart", async () => {
  const attributes = [{ trait_type: "Location", value: "Rio" }, { trait_type: "Year", value: 2026 }, { trait_type: "Commercial Use", value: "No" }, { trait_type: "Creator", value: ME }, { trait_type: "Wallet", value: ISSUER }];
  const { view } = show(token({ metadata: { name: "Loop", image: null, description: null, attributes, licenseType: null, commercialUse: null, ipType: null } }));
  await waitFor(() => expect(fact(view, "Location")).toBe("Rio"));
  expect(fact(view, "Year")).toBe("2026");
  expect(fact(view, "Creator")).toBeNull();
  expect(fact(view, "Wallet")).toBeNull();
  expect(fact(view, "Commercial Use")).toBeNull();
});

test("the collection sits under the name, linking to its page", async () => {
  const { view } = show(token());
  await waitFor(() => expect(collectionLink(view)?.textContent).toBe("Kittens"));
  expect(fact(view, "Collection")).toBeNull();
  expect(view.getByRole("heading", { name: "Loop" }).nextElementSibling?.textContent).toBe("Kittens");
});

const links = (view: { container: HTMLElement }) => Array.from(view.container.querySelectorAll("footer a")).map((a) => [a.textContent, a.getAttribute("href")]);

test("an asset the holder can trade has every owner action as a visible button", () => {
  const { view, calls } = show(token());
  expect(buttons(view)).toEqual(["Sell", "Transfer", "Archive"]);
  expect(links(view)).toEqual([["Remix", "/create/remix/0xc1/7"]]);
  fireEvent.click(view.getByText("Sell"));
  fireEvent.click(view.getByText("Transfer"));
  fireEvent.click(view.getByText("Archive"));
  expect(calls).toEqual(["list 7", "transfer 7", "archive 7"]);
});

test("an edition can be sold and transferred, not remixed or archived", () => {
  const { view } = show(token({ standard: "ERC1155", balances: [{ owner: ME, amount: "1" }] }), { origin: origin({ family: "edition", standard: "ERC1155" }) });
  expect(buttons(view)).toEqual(["Sell", "Transfer"]);
  expect(links(view)).toEqual([]);
});

test("an asset for sale shows its price beside the button that stops the sale", () => {
  const { view, calls } = show(token({ activeOrders: [{ orderHash: "o1", offerer: ME, endTime: "0", offer: { itemType: "ERC721" }, price: { formatted: "12", currency: "USDC" } }] }));
  const sale = view.container.querySelector("[data-sale]")!;
  expect(sale.textContent).toContain("For sale");
  expect(sale.textContent).toContain("12.00 USDC");
  expect(sale.nextElementSibling?.textContent).toBe("Stop selling");
  expect(view.container.textContent).not.toContain("Listed for");
  expect(buttons(view)).toEqual(["Stop selling", "Transfer", "Archive"]);
  fireEvent.click(view.getByText("Stop selling"));
  expect(calls).toEqual(["cancel 7 o1"]);
});

test("offers and other sellers' listings don't show on the card", () => {
  const { view } = show(token({ standard: "ERC1155", balances: [{ owner: ME, amount: "1" }], activeOrders: [
    { orderHash: "b1", offerer: BOB, endTime: "0", offer: { itemType: "ERC20" }, price: { formatted: "5", currency: "USDC" } },
    { orderHash: "l1", offerer: BOB, endTime: "0", offer: { itemType: "ERC1155" }, price: { formatted: "9", currency: "USDC" } },
  ] }), { origin: origin({ family: "edition", standard: "ERC1155" }) });
  expect(view.container.querySelector("[data-sale]")).toBeNull();
  expect(view.container.textContent).not.toContain("5.00");
  expect(buttons(view)).toContain("Sell");
});

test("an expired sale no longer shows", () => {
  const { view } = show(token({ activeOrders: [{ orderHash: "o1", offerer: ME, endTime: "1000", offer: { itemType: "ERC721" }, price: { formatted: "12", currency: "USDC" } }] }));
  expect(view.container.querySelector("[data-sale]")).toBeNull();
  expect(buttons(view)).toContain("Sell");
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
  expect(links(view)).toEqual([]);
});

test("nothing appears only on hover", () => {
  const { view } = show(token());
  expect(view.container.innerHTML).not.toMatch(/group-hover|opacity-0/);
});
