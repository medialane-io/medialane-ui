import { afterEach, expect, test } from "bun:test";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ApiOrder } from "@medialane/sdk";
import { createFakeMarketplaceApp } from "../../testing/fake-marketplace-app.js";
import { useCancelOrder } from "./use-cancel-order.js";

const { control, Wrapper } = createFakeMarketplaceApp();
afterEach(() => control.clear());

const OFFER = { orderHash: "0xoffer", offer: { itemType: "ERC20" }, consideration: { itemType: "ERC1155" } } as unknown as ApiOrder;
const LISTING = { orderHash: "0xlisting", offer: { itemType: "ERC721" }, consideration: { itemType: "ERC20" } } as unknown as ApiOrder;

const cancels = () => control.intents.filter((i) => i.kind === "cancel").map((i) => ({ orderHash: i.params.orderHash, tokenStandard: i.params.tokenStandard }));

test("cancelling an offer sends the NFT standard, signs and executes once", async () => {
  const { result } = renderHook(() => useCancelOrder({}), { wrapper: Wrapper });
  act(() => result.current.select(OFFER));
  await act(async () => { result.current.confirm(); });
  await waitFor(() => expect(result.current.phase).toBe("success"));
  expect(cancels()).toEqual([{ orderHash: "0xoffer", tokenStandard: "ERC1155" }]);
  expect(control.signatures).toBe(1);
  expect(control.executed).toHaveLength(1);
});

test("a tokenStandard option overrides the order's", async () => {
  const { result } = renderHook(() => useCancelOrder({ tokenStandard: "ERC1155" }), { wrapper: Wrapper });
  act(() => result.current.select(LISTING));
  await act(async () => { result.current.confirm(); });
  await waitFor(() => expect(result.current.phase).toBe("success"));
  expect(cancels()).toEqual([{ orderHash: "0xlisting", tokenStandard: "ERC1155" }]);
});

test("a refused signature leaves the cancel retryable, and onSuccess runs only after success", async () => {
  let successes = 0;
  const { result } = renderHook(() => useCancelOrder({ onSuccess: () => { successes++; } }), { wrapper: Wrapper });
  act(() => result.current.select(LISTING));
  control.refuseSignature = true;
  await act(async () => { result.current.confirm(); });
  await waitFor(() => expect(result.current.phase).toBe("error"));
  expect(result.current.retryable).toBe(true);
  expect(control.executed).toHaveLength(0);
  expect(successes).toBe(0);
  control.refuseSignature = false;
  await act(async () => { result.current.confirm(); });
  await waitFor(() => expect(successes).toBe(1));
});

test("dismiss is ignored while busy and clears the order when idle", async () => {
  control.hang = true;
  const { result } = renderHook(() => useCancelOrder({}), { wrapper: Wrapper });
  act(() => result.current.select(LISTING));
  await act(async () => { result.current.confirm(); });
  await waitFor(() => expect(result.current.busy).toBe(true));
  act(() => result.current.dismiss());
  expect(result.current.order).toBe(LISTING);

  const idle = renderHook(() => useCancelOrder({}), { wrapper: Wrapper });
  act(() => idle.result.current.select(LISTING));
  act(() => idle.result.current.dismiss());
  expect(idle.result.current.order).toBeNull();
});
