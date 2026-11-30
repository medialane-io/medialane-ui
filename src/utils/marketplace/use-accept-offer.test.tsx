import { afterEach, expect, test } from "bun:test";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ApiOrder } from "@medialane/sdk";
import { createFakeMarketplaceApp } from "../../testing/fake-marketplace-app.js";
import { useAcceptOffer } from "./use-accept-offer.js";

const { control, Wrapper } = createFakeMarketplaceApp();
afterEach(() => control.clear());

const BID = {
  orderHash: "0xbid",
  offerer: "0xbuyer",
  offer: { itemType: "ERC20" },
  consideration: { itemType: "ERC1155" },
  price: { currency: "USDC", formatted: "5" },
} as unknown as ApiOrder;

const fulfils = () => control.intents.filter((i) => i.kind === "fulfill").map((i) => ({ orderHash: i.params.orderHash, tokenStandard: i.params.tokenStandard }));

test("confirmAccept fulfils once with the order's NFT standard and refreshes listings", async () => {
  let refreshed = 0;
  const { result } = renderHook(() => useAcceptOffer({ mutateListings: () => { refreshed++; } }), { wrapper: Wrapper });
  act(() => result.current.handleAcceptClick(BID));
  await act(async () => { result.current.confirmAccept(); });
  await waitFor(() => expect(result.current.phase).toBe("success"));
  expect(fulfils()).toEqual([{ orderHash: "0xbid", tokenStandard: "ERC1155" }]);
  expect(refreshed).toBe(1);
});

test("with active listings the warning shows first, and proceeding fulfils", async () => {
  const { result } = renderHook(() => useAcceptOffer({ mutateListings: () => {}, activeListings: [{ orderHash: "0xlisting" } as ApiOrder] }), { wrapper: Wrapper });
  act(() => result.current.handleAcceptClick(BID));
  expect(result.current.warningOpen).toBe(true);
  expect(fulfils()).toHaveLength(0);
  await act(async () => { result.current.proceedFromWarning(); });
  await waitFor(() => expect(fulfils()).toHaveLength(1));
});

test("a refused transaction leaves accepting retryable", async () => {
  control.refuseExecute = true;
  const { result } = renderHook(() => useAcceptOffer({ mutateListings: () => {} }), { wrapper: Wrapper });
  act(() => result.current.handleAcceptClick(BID));
  await act(async () => { result.current.confirmAccept(); });
  await waitFor(() => expect(result.current.phase).toBe("error"));
  expect(result.current.retryable).toBe(true);
});

test("busy follows the transaction and blocks dismiss", async () => {
  control.hang = true;
  const { result } = renderHook(() => useAcceptOffer({ mutateListings: () => {} }), { wrapper: Wrapper });
  act(() => result.current.handleAcceptClick(BID));
  await act(async () => { result.current.confirmAccept(); });
  await waitFor(() => expect(result.current.busy).toBe(true));
  act(() => result.current.dismiss());
  expect(result.current.isOpen).toBe(true);
});
