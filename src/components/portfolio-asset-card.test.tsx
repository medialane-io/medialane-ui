import { afterEach, expect, mock, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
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

const show = (t: ApiToken, o: AssetOrigin | null = origin(), viewer: string = ME) =>
  render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MedialaneAppProvider value={{ ...app, walletAddress: viewer }}>
        <PortfolioAssetCard token={t} origin={o} />
      </MedialaneAppProvider>
    </SWRConfig>,
  );

const line = (view: { container: HTMLElement }) => view.container.querySelector("h3")?.nextElementSibling?.textContent ?? null;

test("the card is one link to the asset with the title and one line under it, and nothing else to tap", () => {
  const view = show(token());
  const links = view.container.querySelectorAll("a");
  expect(links.length).toBe(1);
  expect(links[0]!.getAttribute("href")).toContain("/asset/");
  expect(view.container.querySelector("h3")?.textContent).toBe("Loop");
  expect(line(view)).toContain("Created by");
  expect(view.container.querySelectorAll("button").length).toBe(0);
});

test("the card has no hover effects", () => {
  expect(show(token()).container.innerHTML).not.toContain("hover:");
});

test("an asset the viewer created reads Created on its date", () => {
  expect(line(show(token(), origin({ creator: ME })))).toBe("Created on Dec 12, 2026");
});

test("a listed asset shows no price", () => {
  const listed = token({ activeOrders: [{ orderHash: "o1", offer: { itemType: "ERC721" }, price: { formatted: "12", currency: "STRK" } }] });
  expect(show(listed).container.textContent).not.toContain("STRK");
});

test("a plain asset has no type word; a ticket's line starts with Ticket", () => {
  expect(line(show(token()))).not.toContain("Asset");
  cleanup();
  expect(line(show(token({ service: "ip-tickets", standard: "ERC1155" }), origin({ family: "ticket" })))).toMatch(/^Ticket·Organized by/);
});

test("a credential's line names the issuer", () => {
  expect(line(show(token({ service: "certificate-emission" }), origin({ family: "pop", soulbound: true })))).toMatch(/^Credential·Issued by/);
});

test("without a known creator the line is the collection name", () => {
  expect(line(show(token(), origin({ family: "external", creator: null })))).toBe("Kittens");
});

test("an own asset with no creation date falls back to the collection name", () => {
  expect(line(show(token(), origin({ creator: ME, createdAt: null })))).toBe("Kittens");
});

test("an archived asset says Archived", () => {
  expect(line(show(token({ isArchived: true })))).toMatch(/^Archived/);
});
