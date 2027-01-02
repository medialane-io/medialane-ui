import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MedialaneApiError, type ApiSession } from "@medialane/sdk";
import { SignedIn, TEST_WALLET, testOwner, testSession, testWallet } from "../../test-wallet.js";
import { saveRecoveryKeySaved } from "../../utils/recovery-state.js";

mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/link", useRouter: () => ({ push: () => {}, replace: () => {} }) }));
const { LinkAccount } = await import("./link-account.js");
const { ApproveLink } = await import("./approve-link.js");
const { LinkAccountSection } = await import("../settings/link-account-section.js");

const FROM = { name: "Medialane", url: "https://medialane.example/link", origins: ["https://medialane.example"] };
const APPS = [{ name: "NFT Passport", origins: ["https://passport.example"] }];
const KEY = "0xabc";
const LINKED = `0x0${"4f".padStart(63, "7")}`;
const data = (step: string, rest: object = {}) => ({ type: "medialane-link", version: 1, step, ...rest });

/** The window on the other side. What is posted to it is kept with its target. */
const other = () => {
  const posted: { data: unknown; target: string }[] = [];
  return { closed: false, posted, postMessage: (message: unknown, target: string) => void posted.push({ data: message, target }), close: () => {} };
};
const receive = (source: object, origin: string, message: object) =>
  act(async () => {
    window.dispatchEvent(Object.assign(new Event("message"), { data: message, origin, source }));
  });

const realOpen = window.open;
const realFetch = globalThis.fetch;
const realError = console.error;
let events: string[];
beforeEach(() => {
  events = [];
  localStorage.clear();
  console.error = () => {};
  globalThis.fetch = (async () => Response.json(testSession())) as never;
});
afterEach(() => {
  cleanup();
  window.open = realOpen;
  globalThis.fetch = realFetch;
  console.error = realError;
  Object.defineProperty(window, "opener", { value: null, configurable: true });
});

const button = (name: string) => screen.findByRole("button", { name });

function link(over: { api?: object; stored?: ReturnType<typeof testOwner> | null; replace?: boolean } = {}) {
  const popup = other();
  const opened: string[] = [];
  window.open = ((url: string) => (opened.push(url), popup)) as never;
  const linkWallet = mock(async (proof: { walletAddress: string; replace: boolean }) => ({ walletAddress: proof.walletAddress }));
  const app = testWallet({ stored: over.stored ?? null, accountApi: { linkWallet, signInNonce: async () => "0x1", ...over.api } });
  render(
    <SignedIn session={testSession({ walletAddress: null })}>
      <LinkAccount wallet={app.wallet} from={FROM} replace={over.replace} onLinked={() => events.push("linked")} />
    </SignedIn>,
  );
  return { ...app, popup, opened, linkWallet };
}

test("the app makes its own key, asks in a new window, and keeps the wallet that was approved", async () => {
  const app = link();
  fireEvent.click(await button("Continue with my Medialane account"));
  fireEvent.click(await button("Open Medialane"));
  expect(app.opened).toEqual([FROM.url]);
  await receive(app.popup, "https://medialane.example", data("ready"));
  expect(app.popup.posted).toEqual([{ data: data("request", { publicKey: KEY }), target: "https://medialane.example" }]);
  expect(app.wallet.ownerStore.load()).toBeNull();
  await receive(app.popup, "https://medialane.example", data("approved", { walletAddress: LINKED }));
  await waitFor(() => expect(events).toEqual(["linked"]));
  expect(BigInt(app.wallet.ownerStore.load()!.address)).toBe(BigInt(LINKED));
  expect(app.wallet.ownerStore.loadLink()).toBeNull();
  expect(app.linkWallet.mock.calls[0]![0].replace).toBe(false);
});

test("a closed window can be opened again with the same key", async () => {
  const app = link();
  fireEvent.click(await button("Continue with my Medialane account"));
  fireEvent.click(await button("Open Medialane"));
  app.popup.closed = true;
  await screen.findByText("The account was not approved.");
  await button("Open Medialane");
  expect(app.wallet.ownerStore.loadLink()?.ownerPubKey).toBe(KEY);
  expect(events).toEqual([]);
});

test("a browser that blocks the window says so", async () => {
  link();
  window.open = (() => null) as never;
  fireEvent.click(await button("Continue with my Medialane account"));
  fireEvent.click(await button("Open Medialane"));
  await screen.findByText("The browser blocked the window. Allow pop-ups for this page, then try again.");
});

test("a wallet the account cannot take is explained and not saved", async () => {
  const app = link({ api: { linkWallet: async () => { throw new MedialaneApiError(409, "x", undefined, { error: "wallet_on_another_account" }); } } });
  fireEvent.click(await button("Continue with my Medialane account"));
  fireEvent.click(await button("Open Medialane"));
  await receive(app.popup, "https://medialane.example", data("approved", { walletAddress: LINKED }));
  await screen.findByText("This wallet is already on another account here. Sign in with that account's email.");
  expect(app.wallet.ownerStore.load()).toBeNull();
});

function approve(over: { session?: ApiSession | null; owner?: boolean; opener?: ReturnType<typeof other> | null; addDevice?: () => Promise<string>; stored?: ReturnType<typeof testOwner> | null } = {}) {
  const opener = over.opener === undefined ? other() : over.opener;
  Object.defineProperty(window, "opener", { value: opener, configurable: true });
  const addDevice = mock(over.addDevice ?? (async () => "0xtx"));
  const session = over.session === undefined ? testSession() : over.session;
  const app = testWallet({ stored: over.stored === undefined ? testOwner() : over.stored, media: { addDevice } });
  app.wallet.mediaWallet.isOwnerOf = async (_address: string, key: string) => (key === "0x222" ? over.owner ?? false : true);
  render(
    <SignedIn session={session} deployed>
      <ApproveLink wallet={app.wallet} apps={APPS} />
    </SignedIn>,
  );
  return { opener: opener!, addDevice };
}
const ask = (opener: object, origin = "https://passport.example") => receive(opener, origin, data("request", { publicKey: "0x222", name: "Your bank" }));

test("approving names the app from this app's own list, adds the key and answers it", async () => {
  const { opener, addDevice } = approve();
  await waitFor(() => expect(opener.posted).toEqual([{ data: data("ready"), target: "https://passport.example" }]));
  await ask(opener);
  await screen.findByText("Use this account in NFT Passport?");
  screen.getByText("passport.example");
  screen.getByText("me@example.com");
  expect(screen.queryByText(/Your bank/)).toBeNull();
  expect(addDevice).not.toHaveBeenCalled();
  fireEvent.click(await button("Approve"));
  await screen.findByText("Approved");
  expect(addDevice.mock.calls as unknown[]).toEqual([[testOwner(), "0x222"]]);
  expect(opener.posted[1]).toEqual({ data: data("approved", { walletAddress: TEST_WALLET }), target: "https://passport.example" });
});

test("a key that is already on the wallet is not added twice", async () => {
  const { opener, addDevice } = approve({ owner: true });
  await waitFor(() => expect(opener.posted).toHaveLength(1));
  await ask(opener);
  fireEvent.click(await button("Approve"));
  await screen.findByText("Approved");
  expect(addDevice).not.toHaveBeenCalled();
});

test("declining tells the app and adds nothing", async () => {
  const { opener, addDevice } = approve();
  await waitFor(() => expect(opener.posted).toHaveLength(1));
  await ask(opener);
  fireEvent.click(await button("Don't approve"));
  await screen.findByText("Not approved");
  expect(opener.posted[1]!.data).toEqual(data("declined"));
  expect(addDevice).not.toHaveBeenCalled();
});

test("a failed approval stays on screen and can be tried again", async () => {
  let first = true;
  const { opener } = approve({ addDevice: async () => { if (first) { first = false; throw new Error("Failed to fetch"); } return "0xtx"; } });
  await waitFor(() => expect(opener.posted).toHaveLength(1));
  await ask(opener);
  fireEvent.click(await button("Approve"));
  await screen.findByText(/The connection to Medialane dropped/);
  expect(opener.posted).toHaveLength(1);
  fireEvent.click(await button("Approve"));
  await screen.findByText("Approved");
});

test("a site that is not a Medialane app gets nothing on screen", async () => {
  const { opener } = approve();
  await waitFor(() => expect(opener.posted).toHaveLength(1));
  await ask(opener, "https://evil.example");
  expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
});

test("opened on its own, the page asks for nothing", async () => {
  approve({ opener: null });
  await screen.findByText("Open this page from the app");
  expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
});

test("someone without the wallet here signs in first and comes back", async () => {
  const { opener } = approve({ session: null, stored: null });
  const signIn = await screen.findByRole("link", { name: "Sign in" });
  expect(signIn.getAttribute("href")).toBe("/connect?redirect_url=%2Flink");
  expect(opener.posted).toEqual([]);
});

test("replacing a wallet needs its recovery key saved first", async () => {
  const section = () => {
    const { wallet } = testWallet();
    render(<SignedIn deployed><LinkAccountSection wallet={wallet} from={FROM} /></SignedIn>);
  };
  section();
  await screen.findByText("Save the recovery key of the current wallet first.");
  expect(screen.queryByRole("button", { name: "Continue with my Medialane account" })).toBeNull();
  cleanup();
  saveRecoveryKeySaved(TEST_WALLET);
  section();
  await button("Continue with my Medialane account");
});

test("a wallet that already came from another app is not asked for again", async () => {
  saveRecoveryKeySaved(TEST_WALLET);
  const walletRecovery = mock(async () => ({ linked: true }));
  const { wallet } = testWallet({ accountApi: { walletRecovery } });
  render(<SignedIn deployed><LinkAccountSection wallet={wallet} from={FROM} /></SignedIn>);
  await waitFor(() => expect(walletRecovery).toHaveBeenCalled());
  await act(async () => {});
  expect(screen.queryByText("Use my Medialane account")).toBeNull();
});
