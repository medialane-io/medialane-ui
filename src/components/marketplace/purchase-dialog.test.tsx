import { afterEach, expect, mock, test } from "bun:test";
import type { ApiOrder } from "@medialane/sdk";

mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/", useRouter: () => ({ push: () => {} }) }));
globalThis.fetch = (async () => new Response(JSON.stringify({ data: { usd: {} } }))) as unknown as typeof fetch;

const { act, cleanup, fireEvent, render, screen, waitFor } = await import("@testing-library/react");
const { createFakeMarketplaceApp } = await import("../../testing/fake-marketplace-app.js");
const { PurchaseDialog } = await import("./purchase-dialog.js");

afterEach(() => cleanup());

const ORDER = {
  orderHash: "0xorder",
  nftContract: "0xc",
  nftTokenId: "1",
  offer: { itemType: "ERC721", startAmount: "1" },
  consideration: { itemType: "ERC20", startAmount: "1000000000000000000" },
  price: { currency: "STRK", formatted: "1", raw: "1000000000000000000", decimals: 18 },
  token: { name: "Drum Loop", image: null },
} as unknown as ApiOrder;

async function buy() {
  const button = await screen.findByRole("button", { name: /Buy now/ });
  await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
  await act(async () => { fireEvent.click(button); });
}

test("buying with the listing's currency fulfils the order once", async () => {
  const { control, Wrapper } = createFakeMarketplaceApp();
  render(<PurchaseDialog order={ORDER} open onOpenChange={() => {}} />, { wrapper: Wrapper });
  await buy();
  await screen.findByText("Purchase complete");
  expect(control.intents.map((i) => [i.kind, i.params.orderHash])).toEqual([["fulfill", "0xorder"]]);
  expect(control.executed).toHaveLength(1);
});

test("a refused transaction keeps the purchase open to try again", async () => {
  const { control, Wrapper } = createFakeMarketplaceApp();
  control.refuseExecute = true;
  render(<PurchaseDialog order={ORDER} open onOpenChange={() => {}} />, { wrapper: Wrapper });
  await buy();
  await screen.findByRole("button", { name: /Try again/ });
  expect(control.executed).toHaveLength(0);
});

test("Add funds shows only when the app can top up the wallet, and opens it", async () => {
  const withoutTopUp = createFakeMarketplaceApp();
  withoutTopUp.control.emptyWallet = true;
  const first = render(<PurchaseDialog order={ORDER} open onOpenChange={() => {}} />, { wrapper: withoutTopUp.Wrapper });
  await screen.findByText(/Add funds to your wallet/);
  expect(screen.queryByRole("button", { name: "Add funds" })).toBeNull();
  first.unmount();

  let toppedUp = 0;
  const withTopUp = createFakeMarketplaceApp({ onTopUp: () => { toppedUp++; } });
  withTopUp.control.emptyWallet = true;
  render(<PurchaseDialog order={ORDER} open onOpenChange={() => {}} />, { wrapper: withTopUp.Wrapper });
  fireEvent.click(await screen.findByRole("button", { name: "Add funds" }));
  expect(toppedUp).toBe(1);
});

test("without a wallet the purchase dialog closes and hands over to the app's connect action", async () => {
  let asked = 0;
  let closed = 0;
  const { Wrapper } = createFakeMarketplaceApp({ walletAddress: null, connectLabel: "Connect wallet", onRequireWallet: () => { asked++; } });
  render(<PurchaseDialog order={ORDER} open onOpenChange={(v) => { if (!v) closed++; }} />, { wrapper: Wrapper });
  fireEvent.click(await screen.findByRole("button", { name: "Connect wallet" }));
  expect(closed).toBe(1);
  expect(asked).toBe(1);
});

test("after buying, the close button closes the dialog and refreshes once", async () => {
  const { Wrapper } = createFakeMarketplaceApp();
  const log = { opens: [] as boolean[], refreshed: 0 };
  render(<PurchaseDialog order={ORDER} open onOpenChange={(v) => log.opens.push(v)} onSuccess={() => { log.refreshed++; }} />, { wrapper: Wrapper });
  await buy();
  await screen.findByRole("link", { name: "View asset" });
  fireEvent.click(screen.getAllByRole("button", { name: "Close" })[0]!);
  expect(log).toEqual({ opens: [false], refreshed: 1 });
});
