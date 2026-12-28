import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import type { ApiSession } from "@medialane/sdk";
import { SignedIn, TEST_WALLET, testOwner, testSession, testWallet } from "../test-wallet.js";
import { useWalletSession } from "./use-wallet-session.js";

afterEach(cleanup);

const mount = (test: ReturnType<typeof testWallet>, session: ApiSession | null = testSession()) =>
  renderHook(() => useWalletSession(test.wallet), {
    wrapper: ({ children }: { children: ReactNode }) => <SignedIn session={session}>{children}</SignedIn>,
  }).result;

describe("which key is used", () => {
  test("none when nothing is saved", () => {
    expect(mount(testWallet({ stored: null })).current).toMatchObject({ address: null, hasWallet: false, isDeployed: null, signer: null, status: "none" });
  });

  test("none when nobody is signed in, even with a key saved", () => {
    expect(mount(testWallet(), null).current).toMatchObject({ hasWallet: false, signer: null, status: "none" });
  });

  test("never one that is not the signed-in account's wallet", () => {
    const result = mount(testWallet({ stored: testOwner("0x123") }));
    expect(result.current).toMatchObject({ address: null, hasWallet: false, signer: null });
  });

  test("the account's own, with a signer, however its address is written", async () => {
    const padded = "0x" + TEST_WALLET.slice(2).toUpperCase().padStart(64, "0");
    const result = mount(testWallet(), testSession({ walletAddress: padded }));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.signer?.address).toBe(TEST_WALLET);
  });
});

describe("whether the wallet works on this browser", () => {
  test("a wallet that is not deployed needs setup", async () => {
    const result = mount(testWallet({ deployed: async () => false }));
    await waitFor(() => expect(result.current.status).toBe("needs-setup"));
    expect(result.current).toMatchObject({ isDeployed: false, hasWallet: true });
  });

  test("a deploy check that fails leaves it unknown, not undeployed", async () => {
    const result = mount(testWallet({ deployed: async () => { throw new Error("rpc down"); } }));
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 20)));
    expect(result.current).toMatchObject({ isDeployed: null, hasWallet: true });
  });

  test("a key the wallet does not have gives no wallet and no signer", async () => {
    const result = mount(testWallet({ owner: async () => false }));
    await waitFor(() => expect(result.current.status).toBe("needs-setup"));
    expect(result.current).toMatchObject({ address: null, hasWallet: false, signer: null });
  });

  test("a setup that stopped halfway needs setup", async () => {
    const result = mount(testWallet({ account: async () => ({ walletAddress: TEST_WALLET, needsKeySetup: true }) }));
    await waitFor(() => expect(result.current.status).toBe("needs-setup"));
    expect(result.current.hasWallet).toBe(false);
  });

  test("an owner check that fails keeps the wallet usable", async () => {
    const result = mount(testWallet({ owner: async () => { throw new Error("rpc down"); } }));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.hasWallet).toBe(true);
  });
});

test("several components share one deploy check", async () => {
  let checks = 0;
  const { wallet } = testWallet({ deployed: async () => { checks++; return true; } });
  const { result } = renderHook(() => [useWalletSession(wallet), useWalletSession(wallet), useWalletSession(wallet)], {
    wrapper: ({ children }: { children: ReactNode }) => <SignedIn>{children}</SignedIn>,
  });
  await waitFor(() => expect(result.current[0]!.isDeployed).toBe(true));
  expect(checks).toBe(1);
});

test("the deployment is checked again when the saved key changes", async () => {
  const fake = testWallet({ deployed: async () => false });
  const result = mount(fake);
  await waitFor(() => expect(result.current.isDeployed).toBe(false));
  fake.chain.deployed = async () => true;
  await act(async () => fake.wallet.ownerStore.notifyChange());
  await waitFor(() => expect(result.current.isDeployed).toBe(true));
});
