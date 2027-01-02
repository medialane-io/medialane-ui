import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import type { ReactNode } from "react";
import type { AppWallet } from "../../utils/app-wallet.js";

mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/settings", useRouter: () => ({ push: () => {} }) }));

const { act, cleanup, fireEvent, render, screen, waitFor } = await import("@testing-library/react");
const { EmailSettingsPage } = await import("./email-settings-page.js");
const { RecoverySettingsPage } = await import("./recovery-settings-page.js");
const { WalletSettingsPage } = await import("./wallet-settings-page.js");

const { useWalletSession } = await import("../../utils/use-wallet-session.js");

beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

const { SignedIn, testOwner, testSession, testWallet } = await import("../../test-wallet.js");

const off = { enabled: false, state: "none", readyAt: null, securityPeriod: null, newOwnerGuid: null, guardianPubkey: "0x9" };
const Open = ({ children }: { children: ReactNode }) => <>{children}</>;

function recovery(first: object | "down", chain: object = {}) {
  let status: unknown = first;
  const guardians: string[] = [];
  const cancelled: string[] = [];
  const { wallet } = testWallet({
    accountApi: { walletRecovery: async () => { if (status === "down") throw new Error("down"); return status; } },
    media: {
      setFirstGuardian: async (_: unknown, key: string) => { guardians.push(key); status = { ...off, enabled: true }; },
      cancelEscape: async () => { cancelled.push("cancel"); status = { ...off, enabled: true }; },
      ...chain,
    },
  });
  render(<SignedIn deployed><RecoverySettingsPage wallet={wallet} gate={Open} /></SignedIn>);
  return { guardians, cancelled };
}

test("recovery by email says On when the service holds the backup key", async () => {
  recovery({ ...off, enabled: true });
  expect(await screen.findByText("On")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Turn on recovery" })).toBeNull();
});

test("turning recovery by email on registers the service's key", async () => {
  const { guardians } = recovery(off);
  const button = await screen.findByRole("button", { name: "Turn on recovery" });
  await act(async () => { fireEvent.click(button); });
  expect(await screen.findByText("On")).toBeTruthy();
  expect(guardians).toEqual(["0x9"]);
});

test("a recovery in progress can be cancelled", async () => {
  const { cancelled } = recovery({ ...off, enabled: true, state: "waiting", readyAt: 1798000000 });
  const button = await screen.findByRole("button", { name: "Cancel recovery" });
  await act(async () => { fireEvent.click(button); });
  await waitFor(() => expect(!!screen.queryByRole("button", { name: "Cancel recovery" })).toBe(false));
  expect(cancelled).toEqual(["cancel"]);
});

test("a wallet from another app says where its recovery by email is", async () => {
  recovery({ ...off, guardianPubkey: null, linked: true }, { getGuardians: async () => own });
  await screen.findByText("This wallet came from another app. Recovery by email is managed there.");
  expect(screen.queryByRole("button", { name: "Turn on recovery" })).toBeNull();
});

const own = [{ guid: "0x7", storedValue: "0x7", type: "Starknet" }];

test("a wallet with its own guardian is not offered recovery by email", async () => {
  recovery(off, { getGuardians: async () => own });
  expect(await screen.findByText(/has its own guardian/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Turn on recovery" })).toBeNull();
  expect(screen.queryByText(/is replacing the key/)).toBeNull();
});

for (const [status, text] of [["NotReady", /It can finish from/], ["Ready", /It can finish anytime/]] as const) {
  test(`a key replacement by the wallet's own guardian is called out (${status})`, async () => {
    recovery(off, { getGuardians: async () => own, getEscape: async () => ({ escapeType: "Owner", status, readyAt: 1798000000 }) });
    expect(await screen.findByText("A guardian is replacing the key of this wallet.")).toBeTruthy();
    expect(screen.getByText(text)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Cancel recovery" })).toBeNull();
  });
}

test("an expired or guardian-only change is not a key replacement", async () => {
  recovery(off, { getEscape: async () => ({ escapeType: "Owner", status: "Expired", readyAt: 1 }) });
  await screen.findByText("Recovery is off.");
  cleanup();
  recovery(off, { getEscape: async () => ({ escapeType: "Guardian", status: "NotReady", readyAt: 1 }) });
  await screen.findByText("Recovery is off.");
  expect(screen.queryByText(/is replacing the key/)).toBeNull();
});

test("when the service cannot be reached the card says so, still warns from the chain, and can try again", async () => {
  recovery("down", { getEscape: async () => ({ escapeType: "Owner", status: "Ready", readyAt: 1 }) });
  expect(await screen.findByText("The recovery status could not be loaded.")).toBeTruthy();
  expect(screen.getByText("A guardian is replacing the key of this wallet.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
});

const Wallet = ({ wallet }: { wallet: AppWallet }) => (
  <SignedIn deployed><WalletSettingsPage wallet={wallet} explorerUrl="https://explorer.example" /></SignedIn>
);

const chain = (owners: number, guardians: number) =>
  testWallet({ media: { getOwners: async () => Array(owners).fill({}), getGuardians: async () => Array(guardians).fill({}) } }).wallet;

test("the wallet page reads recovery from the chain", async () => {
  render(<Wallet wallet={chain(1, 0)} />);
  expect(await screen.findByText("Not set up")).toBeTruthy();
  cleanup();
  render(<Wallet wallet={chain(1, 1)} />);
  expect(await screen.findByText("Ready")).toBeTruthy();
});

test("showing the recovery key counts as a way to recover from then on", async () => {
  const wallet = chain(1, 0);
  render(<Wallet wallet={wallet} />);
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Show recovery key" })); });
  await screen.findByRole("button", { name: "Copy key" });
  cleanup();
  render(<Wallet wallet={wallet} />);
  expect(await screen.findByText("Ready")).toBeTruthy();
});

test("changing the email saves it and asks for the code already sent", async () => {
  const changed: string[] = [];
  const requested: string[] = [];
  const api = () => ({
    changeMyEmail: async (email: string) => { changed.push(email); },
    requestEmailCode: async (to: string) => { requested.push(to); },
    verifyEmailCode: async () => {},
  }) as never;
  render(<SignedIn session={testSession({ email: "a@b.co" })}><EmailSettingsPage api={api} /></SignedIn>);
  fireEvent.click(screen.getByRole("button", { name: "Change email" }));
  fireEvent.change(screen.getByPlaceholderText("name@example.com"), { target: { value: "new@b.co" } });
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Save" })); });
  expect(await screen.findByText("Verify the email")).toBeTruthy();
  expect(changed).toEqual(["new@b.co"]);
  expect(requested).toEqual([]);
});

test("the switch dialog stays open when the switched key closes the sign-in gate", async () => {
  const { wallet, save } = testWallet({ accountApi: { walletRecovery: async () => off } });
  const Gate = ({ children }: { children: ReactNode }) => (useWalletSession(wallet).hasWallet ? <>{children}</> : <p>gate closed</p>);
  render(<SignedIn deployed><RecoverySettingsPage wallet={wallet} gate={Gate} /></SignedIn>);
  fireEvent.click(await screen.findByRole("button", { name: "Enter recovery key" }));
  expect(await screen.findByRole("dialog")).toBeTruthy();
  await act(async () => save(testOwner("0x123")));
  expect(screen.getByText("gate closed")).toBeTruthy();
  expect(screen.getByRole("dialog")).toBeTruthy();
});
