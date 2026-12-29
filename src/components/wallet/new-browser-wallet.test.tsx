import { afterEach, beforeEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { computeOwnerGuid } from "@medialane/sdk/starknet";
import { SignedIn, TEST_WALLET, testOwner, testWallet } from "../../test-wallet.js";
import { NewBrowserWallet } from "./new-browser-wallet.js";

const off = { enabled: false, state: "none", readyAt: null, securityPeriod: 3 * 86_400, newOwnerGuid: null, guardianPubkey: null };
const mine = { newOwnerGuid: computeOwnerGuid(testOwner().ownerPubKey) };

let calls: string[] = [];
beforeEach(() => void (calls = []));
afterEach(cleanup);

function show(status: object | "down", api: object = {}, prepare: (store: ReturnType<typeof testWallet>["wallet"]["ownerStore"]) => void = () => {}) {
  const { wallet } = testWallet({
    stored: null,
    accountApi: { walletRecovery: async () => { if (status === "down") throw new Error("down"); return status; }, ...api },
  });
  prepare(wallet.ownerStore);
  render(
    <SignedIn>
      <NewBrowserWallet wallet={wallet} onRecovered={() => calls.push("recovered")} onStartNew={() => calls.push("new")} onUseAnotherEmail={() => calls.push("email")} />
    </SignedIn>,
  );
  return wallet.ownerStore;
}
const option = (name: string) => screen.findByRole("button", { name });

test("offers every way forward, and email only when it is on", async () => {
  show(off);
  for (const name of ["Use recovery key", "Start a new wallet", "Use a different email", "Contact support"]) await option(name);
  expect(screen.queryByRole("button", { name: "Link by email" })).toBeNull();
  cleanup();
  show({ ...off, enabled: true });
  await option("Link by email");
  screen.getByText(/after a 3-day safety wait/);
});

test("still offers the other ways when the email status cannot be read", async () => {
  show("down");
  await option("Use recovery key");
});

test("a new wallet is asked about first", async () => {
  show(off);
  fireEvent.click(await option("Start a new wallet"));
  screen.getByText("Items in the current wallet stay there.");
  expect(calls).toEqual([]);
  fireEvent.click(await option("Start a new wallet"));
  expect(calls).toEqual(["new"]);
});

test("linking by email keeps the new key aside until the wait is over", async () => {
  const store = show({ ...off, enabled: true }, { startWalletRecovery: async () => ({ ...off, ...mine, enabled: true, state: "waiting", readyAt: 1798761600 }) });
  fireEvent.click(await option("Link by email"));
  await screen.findByText("Linking by email");
  expect(store.loadRecovery()?.address).toBe(TEST_WALLET);
  expect(store.load()).toBeNull();
  expect(screen.queryByRole("button", { name: "Start a new wallet" })).toBeNull();
});

test("finishing the link saves the key and opens the wallet", async () => {
  const store = show(
    { ...off, ...mine, enabled: true, state: "ready" },
    { completeWalletRecovery: async () => ({}) },
    (s) => s.saveRecovery(testOwner()),
  );
  fireEvent.click(await option("Continue"));
  await waitFor(() => expect(calls).toEqual(["recovered"]));
  expect(store.load()).toEqual(testOwner());
  expect(store.loadRecovery()).toBeNull();
});

test("a recovery started somewhere else is not taken for this browser's", async () => {
  show({ ...off, enabled: true, state: "ready", newOwnerGuid: "0x5" });
  await option("Use recovery key");
  expect(screen.queryByText("Linking by email")).toBeNull();
});

test("support can be written to, a failure keeps the note, and a note is optional", async () => {
  const sent: unknown[] = [];
  let fail = true;
  show(off, { contactSupport: async (body: unknown) => { if (fail) throw new Error("Failed to fetch"); sent.push(body); } });
  fireEvent.click(await option("Contact support"));
  screen.getByText("me@example.com");
  const note = screen.getByLabelText("What happened? (optional)") as HTMLTextAreaElement;
  fireEvent.change(note, { target: { value: "lost phone" } });
  fireEvent.click(await option("Send"));
  await screen.findByText("The connection to Medialane dropped before an answer arrived. Check the internet connection, then repeat this.");
  expect(note.value).toBe("lost phone");
  fail = false;
  fireEvent.change(note, { target: { value: "  " } });
  fireEvent.click(await option("Send"));
  await screen.findByText(/Support replies to/);
  expect(sent).toEqual([{ message: undefined }]);
});
