import { afterEach, beforeEach, expect, mock, test } from "bun:test";

mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/settings", useRouter: () => ({ push: () => {} }) }));

const { act, cleanup, fireEvent, render, screen, waitFor } = await import("@testing-library/react");
const { EmailSettingsPage } = await import("./email-settings-page.js");
const { RecoverySettingsPage } = await import("./recovery-settings-page.js");
const { WalletSettingsPage } = await import("./wallet-settings-page.js");
const { useWalletSecurity } = await import("../../utils/use-wallet-security.js");

beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

const ADDRESS = "0x" + "ab".repeat(31);
const sealed = { address: ADDRESS, ownerPubKey: "0x1" } as never;
const loadSealed = () => sealed;
const unlock = async () => "0x" + "12".repeat(16);
const off = { enabled: false, state: "none", readyAt: null, securityPeriod: null, newOwnerGuid: null, guardianPubkey: "0x9" };

function recovery(first: object) {
  let status = first;
  const guardians: string[] = [];
  const cancelled: string[] = [];
  const api = { account: { walletRecovery: async () => status } } as never;
  const wallet = {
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
  const { cancelled } = recovery({ ...off, enabled: true, state: "pending", readyAt: 1798000000 });
  const button = await screen.findByRole("button", { name: "Cancel recovery" });
  await act(async () => { fireEvent.click(button); });
  await waitFor(() => expect(screen.queryByRole("button", { name: "Cancel recovery" })).toBeNull());
  expect(cancelled).toEqual(["cancel"]);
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
  const codeApi = () => ({ requestEmailCode: async (to: string) => { requested.push(to); }, verifyEmailCode: async () => {} }) as never;
  render(<EmailSettingsPage status={{ email: "a@b.co", verified: true }} changeEmail={async (email) => { changed.push(email); }} markVerified={() => {}} codeApi={codeApi} />);
  fireEvent.click(screen.getByRole("button", { name: "Change email" }));
  fireEvent.change(screen.getByPlaceholderText("name@example.com"), { target: { value: "new@b.co" } });
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Save" })); });
  expect(await screen.findByText("Verify the email")).toBeTruthy();
  expect(changed).toEqual(["new@b.co"]);
  expect(requested).toEqual([]);
});
