import { afterEach, expect, test } from "bun:test";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { SignedIn, TEST_WALLET, testWallet } from "../test-wallet.js";
import { useWalletAdapter } from "./use-wallet-adapter.js";
import { useWalletWrite } from "./use-wallet-write.js";

afterEach(cleanup);

const wrapper = ({ children }: { children: ReactNode }) => <SignedIn deployed>{children}</SignedIn>;

const send = async (fake: ReturnType<typeof testWallet>, execute?: Parameters<ReturnType<typeof useWalletWrite>["run"]>[0]) => {
  const { result } = renderHook(() => useWalletWrite(fake.wallet), { wrapper });
  await act(() => result.current.run(execute ?? ((signer) => signer.execute([]))));
  return result;
};

test("succeeds once the transaction went through, tells Medialane, and locks the key", async () => {
  const fake = testWallet();
  const result = await send(fake);
  expect(result.current).toMatchObject({ status: "success", txHash: "0xtx", error: null });
  expect(fake.synced).toEqual(["0xtx"]);
  expect(fake.locked).toEqual([TEST_WALLET]);
  act(() => result.current.reset());
  expect(result.current).toMatchObject({ status: "idle", txHash: null });
});

test("a transaction that reverted onchain is an error, not a success", async () => {
  const fake = testWallet({ receipt: async () => ({ execution_status: "REVERTED" }) });
  const result = await send(fake);
  expect(result.current.status).toBe("error");
  expect(result.current.error).toContain("reverted onchain");
  expect(fake.synced).toEqual([]);
});

test("an error does not show raw chain text, and locks the key", async () => {
  const fake = testWallet();
  const result = await send(fake, async () => { throw new Error("execution reverted"); });
  expect(result.current.status).toBe("error");
  expect(result.current.error).not.toContain("execution reverted");
  expect(fake.locked).toEqual([TEST_WALLET]);
});

test("does nothing without a wallet", async () => {
  let ran = false;
  const result = await send(testWallet({ stored: null }), async () => { ran = true; });
  expect(ran).toBe(false);
  expect(result.current.status).toBe("idle");
});

test("the adapter gives components the wallet's signer, and locks the key when they are done", async () => {
  const fake = testWallet();
  const { result } = renderHook(() => useWalletAdapter(fake.wallet), { wrapper });
  await waitFor(() => expect(result.current.walletAddress).toBe(TEST_WALLET));
  expect((await result.current.getSigner()).address).toBe(TEST_WALLET);
  expect(result.current.signedIn).toBe(true);
  result.current.releaseSigner();
  expect(fake.locked).toEqual([TEST_WALLET]);
});

test("the adapter asks to refresh when there is no signer", () => {
  const { result } = renderHook(() => useWalletAdapter(testWallet({ stored: null }).wallet), { wrapper });
  expect(() => result.current.getSigner()).toThrow("Refresh to continue.");
});
