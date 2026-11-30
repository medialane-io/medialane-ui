import { afterEach, expect, test } from "bun:test";
import { cleanup, render, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import type { MedialaneClient } from "@medialane/sdk/starknet";
import { MedialaneAppProvider, type MedialaneApp } from "../components/medialane-app.js";
import { useGatedContent } from "./use-gated-content.js";

afterEach(() => cleanup());

const asked: string[] = [];
const appFor = (walletAddress: string | null, signedIn = true): MedialaneApp => ({
  getClient: () =>
    ({ api: { collections: { findGatedContent: async () => { asked.push(walletAddress ?? ""); return walletAddress === "0xa" ? { title: "Bonus", url: "https://x", type: null } : null; } } } }) as unknown as MedialaneClient,
  getSigner: () => { throw new Error("unused"); },
  walletAddress,
  signedIn,
  onRequireWallet: () => {},
});

function Probe() {
  const state = useGatedContent("0xc1");
  return <p>{state.status}</p>;
}

const view = (app: MedialaneApp) => (
  <SWRConfig value={{ provider: () => new Map() }}>
    <MedialaneAppProvider value={app}>
      <Probe />
    </MedialaneAppProvider>
  </SWRConfig>
);

test("gated content is fetched per wallet, so switching accounts refetches", async () => {
  asked.length = 0;
  const r = render(view(appFor("0xa")));
  await waitFor(() => expect(r.getByText("unlocked")).toBeTruthy());
  r.rerender(view(appFor("0xb")));
  await waitFor(() => expect(r.getByText("not_holder")).toBeTruthy());
  expect(asked).toEqual(["0xa", "0xb"]);
});

test("gated content reports signed_out with no wallet and does not fetch", async () => {
  asked.length = 0;
  const r = render(view(appFor(null)));
  expect(r.getByText("signed_out")).toBeTruthy();
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(asked).toEqual([]);
});
