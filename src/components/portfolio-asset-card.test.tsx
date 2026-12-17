import { afterEach, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { SWRConfig } from "swr";
import type { ApiToken } from "@medialane/sdk";
import type { AssetOrigin, MedialaneClient } from "@medialane/sdk/starknet";
import type { MedialaneApp } from "./medialane-app.js";

mock.module("next/image", () => ({ default: ({ alt }: { alt?: string }) => <span data-alt={alt} /> }));

const { PortfolioAssetCard } = await import("./portfolio-asset-card.js");
const { MedialaneAppProvider } = await import("./medialane-app.js");

afterEach(() => cleanup());

const pad = (h: string) => "0x" + BigInt(h).toString(16).padStart(64, "0");
const ME = pad("0xaa");

const token = (over: Record<string, unknown> = {}) =>
  ({
    chain: "STARKNET", contractAddress: "0xc1", tokenId: "7", owner: ME, standard: "ERC721", service: null,
    metadata: { name: "Loop", image: null }, activeOrders: [], ...over,
  }) as unknown as ApiToken;

const origin = (over: Partial<AssetOrigin> = {}): AssetOrigin => ({
  family: "ip-nft", standard: "ERC721", creator: pad("0xa11ce"), createdAt: Date.UTC(2026, 11, 12) / 1000,
  collection: { address: pad("0xc1"), name: "Kittens", symbol: "KIT" }, soulbound: false, window: null, license: null, ...over,
});

const app = {
  getClient: () => ({ api: { creators: { findProfile: async () => ({ name: "Alice Studio" }) } } }) as unknown as MedialaneClient,
  getSigner: () => { throw new Error("unused"); },
  walletAddress: ME,
  onRequireWallet: () => {},
} as MedialaneApp;

const calls: string[] = [];
const handlers = {
  onList: (t: ApiToken) => calls.push(`list ${t.tokenId}`),
  onTransfer: (t: ApiToken) => calls.push(`transfer ${t.tokenId}`),
  onCancel: (t: ApiToken) => calls.push(`cancel ${t.tokenId}`),
  onArchive: (t: ApiToken) => calls.push(`archive ${t.tokenId}`),
};

const show = (t: ApiToken, o: AssetOrigin | null = origin()) =>
  render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MedialaneAppProvider value={app}>
        <PortfolioAssetCard token={t} origin={o} {...handlers} />
      </MedialaneAppProvider>
    </SWRConfig>,
  );

const openMenu = async () => {
  fireEvent.pointerDown(screen.getByLabelText("More actions"), { button: 0, pointerType: "mouse" });
  await screen.findByText("View asset");
};

test("the card is one link to the asset, with collection, title and origin and no link inside it", () => {
  const view = show(token());
  const link = view.container.querySelector("a");
  expect(link?.getAttribute("href")).toContain("/asset/");
  expect(link?.textContent).toContain("Kittens");
  expect(link?.textContent).toContain("Loop");
  expect(link?.textContent).toContain("Created by");
  expect(view.container.querySelectorAll("a a").length).toBe(0);
});

test("an asset of a plain collection has no type badge; a ticket says Ticket", () => {
  expect(show(token()).queryByText("Ticket")).toBeNull();
  cleanup();
  expect(show(token({ service: "ip-tickets", standard: "ERC1155" }), origin({ family: "ticket" })).getByText("Ticket")).toBeTruthy();
});

test("a listed asset shows its price", () => {
  const listed = token({ activeOrders: [{ orderHash: "o1", offer: { itemType: "ERC721" }, price: { formatted: "12", currency: "STRK" } }] });
  expect(show(listed).container.textContent).toContain("12");
});

test("the menu offers Share, Sell and Transfer for a tradable asset", async () => {
  show(token());
  await openMenu();
  expect(screen.getByText("Share")).toBeTruthy();
  expect(screen.getByText("Transfer")).toBeTruthy();
  calls.length = 0;
  fireEvent.click(screen.getByText("Sell"));
  expect(calls).toEqual(["list 7"]);
});

test("a credential can be shared but never sold or transferred", async () => {
  show(token({ service: "certificate-emission" }), origin({ family: "pop", soulbound: true }));
  expect(screen.getByText("Credential")).toBeTruthy();
  await openMenu();
  expect(screen.getByText("Share")).toBeTruthy();
  expect(screen.queryByText("Sell")).toBeNull();
  expect(screen.queryByText("Transfer")).toBeNull();
});

test("a listed asset offers Cancel listing instead of Sell", async () => {
  show(token({ activeOrders: [{ orderHash: "o1", offer: { itemType: "ERC721" }, price: { formatted: "12", currency: "STRK" } }] }));
  await openMenu();
  expect(screen.queryByText("Sell")).toBeNull();
  expect(screen.getByText("Cancel listing")).toBeTruthy();
});

test("an archived asset is labelled and offers no actions on it", async () => {
  show(token({ isArchived: true }));
  expect(screen.getByText("Archived")).toBeTruthy();
  await openMenu();
  for (const action of ["Share", "Sell", "Transfer", "Permanent archive"]) expect(screen.queryByText(action)).toBeNull();
});
