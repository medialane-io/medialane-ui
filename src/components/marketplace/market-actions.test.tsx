import { afterEach, expect, mock, test } from "bun:test";
import type { ApiOrder } from "@medialane/sdk";

mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/", useRouter: () => ({ push: () => {} }) }));
mock.module("next/image", () => ({ default: () => null }));
globalThis.fetch = (async () => new Response(JSON.stringify({ data: { usd: {} } }))) as unknown as typeof fetch;

const { act, cleanup, render, renderHook, screen, waitFor } = await import("@testing-library/react");
const { createFakeMarketplaceApp } = await import("../../testing/fake-marketplace-app.js");
const { useMarketActions } = await import("./market-actions.js");
const { useAssetMarketActions } = await import("./asset-market-actions.js");
const { useCounterOfferActions } = await import("./portfolio-actions.js");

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

test("action modules load their dialogs lazily, through one module", async () => {
  const DIALOG_IMPORT = /from "\.\/(purchase|offer|listing|transfer-asset|accept-offer|cancel-order|counter-offer)-dialog\.js"/;
  for (const file of ["./market-actions.tsx", "./asset-market-actions.tsx", "./portfolio-actions.tsx"]) {
    const src = await Bun.file(new URL(file, import.meta.url)).text();
    expect(src.match(DIALOG_IMPORT)?.[0] ?? null, file).toBeNull();
  }
});

test("buying from a collection or home page opens the purchase dialog", async () => {
  const { Wrapper } = createFakeMarketplaceApp();
  const { result } = renderHook(() => useMarketActions(), { wrapper: Wrapper });
  act(() => result.current.buy(ORDER));
  render(<>{result.current.dialogs}</>, { wrapper: Wrapper });
  expect(await screen.findByRole("button", { name: /Buy now/ })).toBeTruthy();
});

test("listing from the asset page opens the listing dialog", async () => {
  const { Wrapper } = createFakeMarketplaceApp();
  const context = { contract: "0xc", tokenId: "1", tokenName: "Drum Loop", tokenImage: null, tokenStandard: "ERC721", quantityOwned: null, activeListings: [], mutateListings: () => {} };
  const { result } = renderHook(() => useAssetMarketActions(context as never), { wrapper: Wrapper });
  act(() => result.current.list?.());
  render(<>{result.current.dialogs}</>, { wrapper: Wrapper });
  expect(await screen.findByRole("button", { name: /^Sell$/ })).toBeTruthy();
});

test("accepting a counter-offer fulfils it and refreshes the portfolio", async () => {
  const { control, Wrapper } = createFakeMarketplaceApp();
  let refreshed = 0;
  const COUNTER = { orderHash: "0xcounter", offer: { itemType: "ERC20" }, consideration: { itemType: "ERC721" } } as unknown as ApiOrder;
  const { result } = renderHook(() => useCounterOfferActions({ refresh: () => { refreshed++; } }), { wrapper: Wrapper });
  await act(async () => { result.current.accept?.(COUNTER); });
  await waitFor(() => expect(refreshed).toBe(1));
  expect(control.intents.map((i) => [i.kind, i.params.orderHash, i.params.tokenStandard])).toEqual([["fulfill", "0xcounter", "ERC721"]]);
});

test("transferring from the portfolio warns about a sale, not about an offer", async () => {
  const { useAssetActions } = await import("./portfolio-actions.js");
  const token = (orders: unknown[]) => ({ chain: "STARKNET", contractAddress: "0xc", tokenId: "1", standard: "ERC721", metadata: { name: "Drum Loop", image: null }, activeOrders: orders }) as never;
  const offer = { ...ORDER, orderHash: "0xbid", endTime: "0", offer: { itemType: "ERC20", startAmount: "1" } };
  const sale = { ...ORDER, endTime: "0" };
  for (const [orders, warned] of [[[offer], false], [[offer, sale], true]] as const) {
    const { Wrapper } = createFakeMarketplaceApp();
    const { result } = renderHook(() => useAssetActions({ refresh: () => {} }), { wrapper: Wrapper });
    act(() => result.current.transfer(token([...orders])));
    const view = render(<>{result.current.dialogs}</>, { wrapper: Wrapper });
    await waitFor(() => expect(view.container.ownerDocument.body.textContent).toContain("Drum Loop"));
    expect(view.container.ownerDocument.body.textContent?.includes("Cancel the active listing first.")).toBe(warned);
    cleanup();
  }
});

test("selling from the portfolio shows how many copies the wallet holds", async () => {
  const { useAssetActions } = await import("./portfolio-actions.js");
  const { Wrapper } = createFakeMarketplaceApp();
  const token = { chain: "STARKNET", contractAddress: "0xc", tokenId: "1", standard: "ERC1155", metadata: { name: "Drum Loop", image: null }, balances: [{ owner: "0xdef", amount: "3" }, { owner: "0xabc", amount: "88" }] } as never;
  const { result } = renderHook(() => useAssetActions({ refresh: () => {} }), { wrapper: Wrapper });
  act(() => result.current.list(token));
  render(<>{result.current.dialogs}</>, { wrapper: Wrapper });
  expect(await screen.findByText("88 owned")).toBeTruthy();
});
