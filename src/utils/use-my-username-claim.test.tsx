import { afterEach, expect, test } from "bun:test";
import { cleanup, render, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import type { MedialaneClient } from "@medialane/sdk/starknet";
import { MedialaneAppProvider, type MedialaneApp } from "../components/medialane-app.js";
import { useMyUsernameClaim } from "./use-my-username-claim.js";

afterEach(() => cleanup());

const asked: string[] = [];
const appFor = (walletAddress: string | null, signedIn = true): MedialaneApp => ({
  getClient: () =>
    ({ api: { creators: { myUsernameClaim: async () => { asked.push(walletAddress ?? ""); return { username: walletAddress === "0xa" ? "alice" : "bob", claim: null }; } } } }) as unknown as MedialaneClient,
  getSigner: () => { throw new Error("unused"); },
  walletAddress,
  signedIn,
  onRequireWallet: () => {},
});

function Probe() {
  const { username } = useMyUsernameClaim();
  return <p>{username ?? "none"}</p>;
}

const view = (app: MedialaneApp) => (
  <SWRConfig value={{ provider: () => new Map() }}>
    <MedialaneAppProvider value={app}>
      <Probe />
    </MedialaneAppProvider>
  </SWRConfig>
);

test("the username claim is keyed by wallet, so a second account never sees the first one's", async () => {
  asked.length = 0;
  const r = render(view(appFor("0xa")));
  await waitFor(() => expect(r.getByText("alice")).toBeTruthy());
  r.rerender(view(appFor("0xb")));
  await waitFor(() => expect(r.getByText("bob")).toBeTruthy());
  expect(asked).toEqual(["0xa", "0xb"]);
});

test("no claim is fetched until signed in", async () => {
  asked.length = 0;
  const r = render(view(appFor("0xa", false)));
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(r.getByText("none")).toBeTruthy();
  expect(asked).toEqual([]);
});
