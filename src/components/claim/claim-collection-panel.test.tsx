import { afterEach, expect, mock, test } from "bun:test";

mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/", useRouter: () => ({ push: () => {} }) }));

const { act, cleanup, fireEvent, render, screen } = await import("@testing-library/react");
const { MedialaneAppProvider } = await import("../medialane-app.js");
const { ClaimCollectionPanel } = await import("./claim-collection-panel.js");
import type { MedialaneApp } from "../medialane-app.js";

afterEach(() => cleanup());

const ADDRESS = "0x" + "a".repeat(64);

function appWith(over: Partial<MedialaneApp>, claim: (contract: string, wallet: string) => Promise<unknown>) {
  return {
    getClient: () => ({ api: { collections: { claim, requestClaim: async () => ({}) }, coins: { claim: async () => ({ verified: false }) } } }) as never,
    getSigner: () => { throw new Error("unused"); },
    walletAddress: "0xabc",
    onRequireWallet: () => {},
    connectLabel: "Connect wallet",
    ...over,
  } as MedialaneApp;
}

test("without a wallet the panel asks to connect through the app", () => {
  let asked = 0;
  render(
    <MedialaneAppProvider value={appWith({ walletAddress: null, onRequireWallet: () => { asked++; } }, async () => ({ verified: true }))}>
      <ClaimCollectionPanel />
    </MedialaneAppProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Connect wallet" }));
  expect(asked).toBe(1);
});

test("a verified claim signs in first, claims for the wallet and shows success", async () => {
  const calls: string[] = [];
  const app = appWith({ ensureSignedIn: async () => { calls.push("sign-in"); } }, async (contract, wallet) => { calls.push(`claim ${contract} ${wallet}`); return { verified: true, collection: { contractAddress: contract, name: "Drums" } }; });
  render(<MedialaneAppProvider value={app}><ClaimCollectionPanel /></MedialaneAppProvider>);
  fireEvent.change(screen.getByLabelText("Contract address"), { target: { value: ADDRESS } });
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Verify & claim" })); });
  expect(await screen.findByText("Collection claimed successfully")).toBeTruthy();
  expect(calls).toEqual(["sign-in", `claim ${ADDRESS} 0xabc`]);
});

test("an unverified claim offers manual review with the reason", async () => {
  const app = appWith({}, async () => ({ verified: false, reason: "Not the owner" }));
  render(<MedialaneAppProvider value={app}><ClaimCollectionPanel /></MedialaneAppProvider>);
  fireEvent.change(screen.getByLabelText("Contract address"), { target: { value: ADDRESS } });
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Verify & claim" })); });
  expect(await screen.findByText("Manual verification required")).toBeTruthy();
  expect(screen.getByText(/Not the owner/)).toBeTruthy();
});
