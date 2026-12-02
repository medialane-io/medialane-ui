import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { MedialaneAppProvider, type MedialaneApp } from "./medialane-app.js";
import { ClaimCoinPanel } from "./claim-coin-panel.js";

afterEach(cleanup);

const COIN = "0x0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

function renderPanel(claim: () => Promise<unknown>) {
  const value = {
    getClient: () => ({ api: { coins: { claim } } }),
    getSigner: () => { throw new Error("unused"); },
    walletAddress: "0xabc",
    onRequireWallet: () => {},
    ensureSignedIn: async () => {},
  } as unknown as MedialaneApp;
  return render(<MedialaneAppProvider value={value}><ClaimCoinPanel /></MedialaneAppProvider>);
}

test("a verified coin is claimed", async () => {
  const view = renderPanel(async () => ({ verified: true, coin: null }));
  fireEvent.change(view.getByLabelText("Contract address"), { target: { value: COIN } });
  fireEvent.click(view.getByRole("button", { name: "Verify & claim" }));
  await view.findByText("Coin claimed");
});

test("a refused claim says why in plain words and can be tried again", async () => {
  const view = renderPanel(async () => ({ verified: false, reason: "owner_mismatch" }));
  fireEvent.change(view.getByLabelText("Contract address"), { target: { value: COIN } });
  fireEvent.click(view.getByRole("button", { name: "Verify & claim" }));
  await view.findByText("Owned by a different wallet");
  expect(view.getByRole("button", { name: "Try again" })).toBeTruthy();
});
