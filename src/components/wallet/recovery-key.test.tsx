import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { encodeRecoveryKey, generateStarkKeyPair, siwsTypedData } from "@medialane/sdk/starknet";
import { SignedIn, TEST_WALLET, testOwner, testSession, testWallet } from "../../test-wallet.js";
import { RecoverWalletDialog } from "./recover-wallet-dialog.js";
import { RecoveryKeyRestore } from "./recovery-key-restore.js";

const OTHER = "0x071c174b93d24b72fc4b25e1d28fce1267e30c4c57fa4b0980a403a97fa84f5f";
const { privateKeyHex } = generateStarkKeyPair();
const keyFor = (walletAddress: string) => encodeRecoveryKey({ walletAddress, privateKey: privateKeyHex });
const paste = (value: string) => fireEvent.change(screen.getByLabelText("Recovery key"), { target: { value } });
const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;

afterEach(cleanup);

describe("restoring the account's wallet", () => {
  let restored = 0;
  beforeEach(() => void (restored = 0));
  const show = (over: Parameters<typeof testWallet>[0] = {}, walletAddress: string | null = TEST_WALLET) => {
    const { wallet } = testWallet(over);
    render(<SignedIn session={testSession({ walletAddress })}><RecoveryKeyRestore wallet={wallet} onRestored={() => restored++} /></SignedIn>);
    return wallet.ownerStore;
  };

  test("another wallet's key is refused, and the key on this browser stays", () => {
    const store = show();
    paste(keyFor(OTHER));
    screen.getByText("This key is for a different wallet.");
    expect(button("Restore account").disabled).toBe(true);
    fireEvent.click(button("Restore account"));
    expect(store.load()).toEqual(testOwner());
    expect(restored).toBe(0);
  });

  test("the account's own key is restored, however its address is written", async () => {
    const store = show({ stored: null }, TEST_WALLET.replace("0x", "0x000").toUpperCase().replace("0X", "0x"));
    paste(keyFor(TEST_WALLET));
    fireEvent.click(button("Restore account"));
    await waitFor(() => expect(restored).toBe(1));
    expect(store.load()?.ownerPubKey).toBe("0xdef");
  });

  for (const [why, chain, text] of [
    ["was removed from the wallet", { owner: async () => false }, "This key does not open a wallet."],
    ["is for a wallet that does not exist", { deployed: async () => false }, "This key does not open a wallet."],
    ["cannot be checked", { owner: async () => { throw new Error("Failed to fetch"); } }, "The connection to Medialane dropped before an answer arrived. Check the internet connection, then repeat this."],
  ] as const) {
    test(`a key that ${why} is not saved, and says why`, async () => {
      const store = show({ stored: null, ...chain });
      paste(keyFor(TEST_WALLET));
      fireEvent.click(button("Restore account"));
      await screen.findByText(text);
      expect(store.load()).toBeNull();
      expect(restored).toBe(0);
      expect(button("Restore account").disabled).toBe(false);
    });
  }

  test("something that is not a recovery key says so", () => {
    show();
    paste("medialane-recovery:v1:0x12");
    screen.getByText("Paste the full medialane-recovery key.");
    expect(button("Restore account").disabled).toBe(true);
  });

  test("without a known wallet nothing can be restored", () => {
    show({}, null);
    paste(keyFor(TEST_WALLET));
    expect(button("Restore account").disabled).toBe(true);
  });
});

describe("switching to another wallet", () => {
  const realFetch = globalThis.fetch;
  let events: string[] = [];
  beforeEach(() => {
    events = [];
    globalThis.fetch = (async (url: string) => {
      events.push(String(url).endsWith("/api/proxy/v1/auth/siws/nonce") ? "proof" : `other ${url}`);
      return Response.json({ nonce: "abc123", typedData: siwsTypedData(OTHER, "abc123") });
    }) as unknown as typeof fetch;
  });
  afterEach(() => void (globalThis.fetch = realFetch));

  const show = (over: Parameters<typeof testWallet>[0] = {}) => {
    const { wallet } = testWallet({
      accountApi: { recoverWalletWithKey: async (proof: { walletAddress: string }) => void events.push(`switched ${proof.walletAddress}`) },
      ...over,
    });
    wallet.ownerStore.onChange(() => events.push("saved"));
    render(<SignedIn><RecoverWalletDialog wallet={wallet} open onOpenChange={() => {}} /></SignedIn>);
    return wallet.ownerStore;
  };

  test("warns first, and waits for a recovery key", () => {
    show();
    expect(screen.getAllByText(/Save the current recovery key first/).length).toBeGreaterThan(0);
    expect(button("Recover wallet").disabled).toBe(true);
    paste("not a key");
    expect(button("Recover wallet").disabled).toBe(true);
    paste(keyFor(OTHER));
    expect(button("Recover wallet").disabled).toBe(false);
  });

  test("the account switches before the browser does, and Continue reloads the page", async () => {
    const store = show();
    paste(keyFor(OTHER));
    fireEvent.click(button("Recover wallet"));
    await screen.findByText("Wallet recovered");
    expect(events).toEqual(["proof", `switched ${OTHER}`, "saved"]);
    expect(store.load()?.address).toBe(OTHER);
    let reloads = 0;
    const original = window.location;
    Object.defineProperty(window, "location", { configurable: true, value: { ...original, reload: () => reloads++ } });
    fireEvent.click(button("Continue"));
    Object.defineProperty(window, "location", { configurable: true, value: original });
    expect(reloads).toBe(1);
  });

  test("a key that does not open a wallet changes nothing", async () => {
    const store = show({ owner: async () => false });
    paste(keyFor(OTHER));
    fireEvent.click(button("Recover wallet"));
    await screen.findByText("This key does not open a wallet.");
    expect(events).toEqual([]);
    expect(store.load()).toEqual(testOwner());
  });

  test("when the account is not switched, the browser keeps its key", async () => {
    const store = show({ accountApi: { recoverWalletWithKey: async () => { throw new Error("Failed to fetch"); } } });
    paste(keyFor(OTHER));
    fireEvent.click(button("Recover wallet"));
    await screen.findByText("The connection to Medialane dropped before an answer arrived. Check the internet connection, then repeat this.");
    expect(events).toEqual(["proof"]);
    expect(store.load()).toEqual(testOwner());
  });
});
