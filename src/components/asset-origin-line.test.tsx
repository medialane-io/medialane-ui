import { afterEach, expect, test } from "bun:test";
import { cleanup, render, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import type { AssetArrival, AssetOrigin, MedialaneClient } from "@medialane/sdk/starknet";
import { MedialaneAppProvider, type MedialaneApp } from "./medialane-app.js";
import { AssetOriginLine } from "./asset-origin-line.js";

afterEach(() => cleanup());

const pad = (h: string) => "0x" + BigInt(h).toString(16).padStart(64, "0");
const ALICE = pad("0xa11ce");
const BOB = pad("0xb0b");

const origin = (over: Partial<AssetOrigin> = {}): AssetOrigin => ({
  family: "ip-nft", standard: "ERC721", creator: ALICE, createdAt: Date.UTC(2026, 11, 12) / 1000,
  collection: { address: pad("0xc1"), name: "Kittens", symbol: "KAT" }, soulbound: false, window: null, license: null, ...over,
});

const app: MedialaneApp = {
  getClient: () =>
    ({ api: { creators: { findProfile: async (address: string) => (address === ALICE ? { name: "Alice Studio" } : null) } } }) as unknown as MedialaneClient,
  getSigner: () => { throw new Error("unused"); },
  walletAddress: null,
  onRequireWallet: () => {},
};

const show = (o: AssetOrigin, arrival?: AssetArrival | null) =>
  render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MedialaneAppProvider value={app}>
        <AssetOriginLine origin={o} arrival={arrival} />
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
  await waitFor(() => expect(r.container.textContent).toMatch(/0x0+b0b|0x0000…0b0b|0b0b/));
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
