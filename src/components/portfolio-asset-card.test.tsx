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

const card = (view: { container: HTMLElement }) => view.container.querySelector("[data-card]")?.getAttribute("data-card");
const text = (view: { container: HTMLElement }) => view.container.textContent ?? "";
const SEC = (y: number, m: number, d: number) => Date.UTC(y, m, d, 12) / 1000;

test("every card is one link to the asset with nothing else to tap and no hover effects", () => {
  for (const [t, o] of [
    [token(), origin()],
    [token({ service: "certificate-emission" }), origin({ family: "pop", soulbound: true })],
    [token({ service: "ip-tickets", standard: "ERC1155" }), origin({ family: "ticket", window: { start: SEC(2027, 0, 9), end: null } })],
  ] as const) {
    const view = show(t, o);
    const links = view.container.querySelectorAll("a");
    expect(links.length).toBe(1);
    expect(links[0]!.getAttribute("href")).toContain("/asset/");
    expect(view.container.querySelectorAll("button").length).toBe(0);
    expect(view.container.innerHTML).not.toContain("hover:");
    cleanup();
  }
});

test("an artwork is the picture with its name and origin on it", () => {
  const view = show(token());
  expect(card(view)).toBe("artwork");
  expect(view.container.querySelector("h3")?.textContent).toBe("Loop");
  expect(text(view)).toContain("Created by");
});

test("an artwork the viewer created reads Created on its date", () => {
  expect(text(show(token(), origin({ creator: ME })))).toContain("Created on Dec 12, 2026");
});

test("a certificate is a certificate naming its issuer", () => {
  const view = show(token({ service: "certificate-emission" }), origin({ family: "pop", soulbound: true }));
  expect(card(view)).toBe("credential");
  expect(text(view)).toContain("Certificate");
  expect(text(view)).toContain("Issued by");
  expect(text(view)).toContain("Loop");
});

test("another credential is called a credential", () => {
  expect(text(show(token({ service: "pop-protocol" }), origin({ family: "pop", soulbound: true })))).toContain("Credential");
});

test("a ticket is a stub with the event day and month", () => {
  const view = show(token({ service: "ip-tickets", standard: "ERC1155" }), origin({ family: "ticket", window: { start: SEC(2027, 0, 9), end: null } }));
  expect(card(view)).toBe("ticket");
  expect(view.container.querySelector("[data-event-day]")?.textContent).toBe("9");
  expect(view.container.querySelector("[data-event-month]")?.textContent).toBe("Jan");
  expect(text(view)).toContain("Organized by");
});

test("a ticket without an event date still names its organizer", () => {
  const view = show(token({ service: "ip-tickets", standard: "ERC1155" }), origin({ family: "ticket", window: null }));
  expect(view.container.querySelector("[data-event-day]")).toBeNull();
  expect(text(view)).toContain("Organized by");
});

test("a membership is a pass with how long it is valid", () => {
  const view = show(token({ service: "ip-club" }), origin({ family: "membership", window: { start: null, end: SEC(2027, 5, 30) } }));
  expect(card(view)).toBe("membership");
  expect(text(view)).toContain("Membership");
  expect(text(view)).toContain("Valid until");
  expect(text(view)).toContain("Jun 30, 2027");
});

test("a license is a license with its expiry", () => {
  const view = show(token(), origin({ family: "license", license: { asset: { contract: "0xc2", tokenId: "1" }, expiresAt: SEC(2027, 2, 1), transferable: false } }));
  expect(card(view)).toBe("license");
  expect(text(view)).toContain("License");
  expect(text(view)).toContain("Licensed by");
  expect(text(view)).toContain("Expires");
  expect(text(view)).toContain("Mar 1, 2027");
});

test("without an origin the card follows the collection's service", () => {
  expect(card(show(token({ service: "certificate-emission" }), null))).toBe("credential");
});

test("a listed asset shows no price", () => {
  const listed = token({ activeOrders: [{ orderHash: "o1", offer: { itemType: "ERC721" }, price: { formatted: "12", currency: "STRK" } }] });
  expect(text(show(listed))).not.toContain("STRK");
});

test("without a known creator an artwork names its collection", () => {
  expect(text(show(token(), origin({ family: "external", creator: null })))).toContain("Kittens");
});

test("an archived asset says Archived", () => {
  expect(text(show(token({ isArchived: true })))).toContain("Archived");
});
