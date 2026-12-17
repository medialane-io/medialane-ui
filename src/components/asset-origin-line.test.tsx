import { afterEach, expect, test } from "bun:test";
import { cleanup, render, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import type { AssetArrival, AssetOrigin, MedialaneClient } from "@medialane/sdk/starknet";
import { MedialaneAppProvider, type MedialaneApp } from "./medialane-app.js";
import { AssetOriginLine } from "./asset-origin-line.js";

afterEach(() => { cleanup(); VIEWER = null; });

const pad = (h: string) => "0x" + BigInt(h).toString(16).padStart(64, "0");
const ALICE = pad("0xa11ce");
const BOB = pad("0xb0b");

const origin = (over: Partial<AssetOrigin> = {}): AssetOrigin => ({
  family: "ip-nft", standard: "ERC721", creator: ALICE, createdAt: Date.UTC(2026, 11, 12) / 1000,
  collection: { address: pad("0xc1"), name: "Kittens", symbol: "KAT" }, soulbound: false, window: null, license: null, ...over,
});

let VIEWER: string | null = null;
const app = {
  getClient: () =>
    ({ api: { creators: { findProfile: async (address: string) => (address === ALICE ? { name: "Alice Studio" } : null) } } }) as unknown as MedialaneClient,
  getSigner: () => { throw new Error("unused"); },
  get walletAddress() { return VIEWER; },
  onRequireWallet: () => {},
} as MedialaneApp;

const show = (o: AssetOrigin, arrival?: AssetArrival | null, links = true) =>
  render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MedialaneAppProvider value={app}>
        <AssetOriginLine origin={o} arrival={arrival} links={links} />
      </MedialaneAppProvider>
    </SWRConfig>,
  );

test("an IP asset reads 'Created by' the profile name, with the date", async () => {
  const r = show(origin());
  await waitFor(() => expect(r.getByText("Alice Studio")).toBeTruthy());
  expect(r.container.textContent).toContain("Created by");
  expect(r.container.textContent).toContain("2026");
  expect(r.getByText("Alice Studio").closest("a")?.getAttribute("href")).toContain(ALICE);
});

test("without a profile the creator is a short address", async () => {
  const r = show(origin({ creator: BOB }));
  await waitFor(() => expect(r.container.textContent).toContain("0xb0b"));
  expect(r.container.textContent).not.toContain(BOB);
});

test("each family has its own verb", () => {
  const verbs: [AssetOrigin["family"], string][] = [
    ["edition", "Created by"], ["pop", "Issued by"], ["drop", "Released by"],
    ["ticket", "Organized by"], ["membership", "Organized by"], ["license", "Licensed by"],
  ];
  for (const [family, verb] of verbs) {
    cleanup();
    expect(show(origin({ family, createdAt: null })).container.textContent).toContain(verb);
  }
});

test("an external asset shows no creator line", () => {
  expect(show(origin({ family: "external", creator: null, createdAt: null })).container.textContent).toBe("");
});

test("a minted arrival reads 'Received on', a transfer reads 'Received from … on …'", async () => {
  const at = Date.UTC(2026, 11, 15) / 1000;
  const minted = show(origin(), { from: pad("0x0"), operator: null, at, minted: true });
  expect(minted.container.textContent).toContain("Received on");
  cleanup();
  const sent = show(origin(), { from: ALICE, operator: null, at, minted: false });
  await waitFor(() => expect(sent.container.textContent).toContain("Received from"));
  expect(sent.getAllByText("Alice Studio").length).toBeGreaterThan(0);
});

test("an address reads like the header's, without leading zeros", async () => {
  const r = show(origin({ creator: pad("0x22d1bd9ab0f06db8b660236e142c6dcf15f2b3c20efd5806860f8065a3fe981") }));
  await waitFor(() => expect(r.container.textContent).toContain("0x22d1…e981"));
});

test("an asset the viewer created reads 'Created on' with the date and no name", () => {
  VIEWER = "0xa11ce";
  const r = show(origin());
  expect(r.container.textContent).toContain("Created on");
  expect(r.container.textContent).not.toContain("a11ce");
  expect(r.container.textContent).not.toContain("Alice Studio");
});

test("without links the names are plain text", async () => {
  const r = show(origin(), null, false);
  await waitFor(() => expect(r.container.textContent).toContain("Alice Studio"));
  expect(r.container.querySelector("a")).toBeNull();
});
