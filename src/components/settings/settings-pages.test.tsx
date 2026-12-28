import { afterEach, beforeEach, expect, mock, test } from "bun:test";

mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/settings", useRouter: () => ({ push: () => {} }) }));

const { act, cleanup, fireEvent, render, screen, waitFor } = await import("@testing-library/react");
const { EmailSettingsPage } = await import("./email-settings-page.js");
const { RecoverySettingsPage } = await import("./recovery-settings-page.js");
const { WalletSettingsPage } = await import("./wallet-settings-page.js");
const { useWalletSecurity } = await import("../../utils/use-wallet-security.js");

beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

const { SignedIn, testSession } = await import("../../test-wallet.js");

const ADDRESS = "0x" + "ab".repeat(31);
const sealed = { address: ADDRESS, ownerPubKey: "0x1" } as never;
const loadSealed = () => sealed;
const unlock = async () => "0x" + "12".repeat(16);
const off = { enabled: false, state: "none", readyAt: null, securityPeriod: null, newOwnerGuid: null, guardianPubkey: "0x9" };

const quiet = { getGuardians: async () => [], getEscape: async () => null };

function recovery(first: object | "down", chain: object = {}) {
  let status: unknown = first;
  const guardians: string[] = [];
  const cancelled: string[] = [];
  const api = { account: { walletRecovery: async () => { if (status === "down") throw new Error("down"); return status; } } } as never;
  const wallet = {
    ...quiet,
    ...chain,
    setFirstGuardian: async (_: unknown, key: string) => { guardians.push(key); status = { ...off, enabled: true }; },
    cancelEscape: async () => { cancelled.push("cancel"); status = { ...off, enabled: true }; },
  } as never;
  const getApi = () => api;
  render(<RecoverySettingsPage address={ADDRESS} api={getApi} wallet={wallet} loadSealed={loadSealed} unlock={unlock} recoverWithKey={<button type="button">Enter recovery key</button>} />);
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
  await waitFor(() => expect(screen.queryByRole("button", { name: "Cancel recovery" })).toBeNull());
  expect(cancelled).toEqual(["cancel"]);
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

function Wallet({ wallet }: { wallet: never }) {
  const security = useWalletSecurity(ADDRESS, wallet);
  return <WalletSettingsPage address={ADDRESS} isDeployed explorerUrl="https://explorer.example" security={security} loadSealed={loadSealed} unlock={unlock} />;
}

const chain = (owners: number, guardians: number) => ({ getOwners: async () => Array(owners).fill({}), getGuardians: async () => Array(guardians).fill({}) }) as never;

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
