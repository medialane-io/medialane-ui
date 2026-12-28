import { describe, expect, test } from "bun:test";
import { TEST_WALLET, testOwner, testWallet } from "../test-wallet.js";
import { checkWalletStep, walletStep } from "./wallet-step.js";

const onWallet = (address: string) => ({ address, onWallet: true });

const WALLET = "0x01575d29b83d7828cd1d833ef785083b809adeb187b6ac14aab21db568f2bf02";

describe("the wallet step for a signed-in user", () => {
  test("a new account has no wallet yet: create it (a new io user)", () => {
    expect(walletStep(null, null)).toEqual({ type: "wallet-setup" });
  });

  test("an account that exists but never got a wallet: create it (the retry after a failed first try)", () => {
    expect(walletStep(null, null)).toEqual({ type: "wallet-setup" });
  });

  test("a returning user whose wallet already has their key on this browser is finished (a returning io user)", () => {
    expect(walletStep({ walletAddress: WALLET, needsKeySetup: false }, onWallet(WALLET))).toEqual({ type: "finish" });
  });

  test("the same wallet written differently on this browser still counts as this browser's key", () => {
    const padded = "0x" + WALLET.slice(2).toUpperCase();
    expect(walletStep({ walletAddress: WALLET, needsKeySetup: false }, onWallet(padded))).toEqual({ type: "finish" });
  });

  test("a returning user on a browser without their key is asked for their recovery key (a new browser)", () => {
    expect(walletStep({ walletAddress: WALLET, needsKeySetup: false }, null)).toEqual({
      type: "restore-key",
      walletAddress: WALLET,
    });
  });

  test("a browser holding a key for a different wallet is also asked for their recovery key", () => {
    expect(walletStep({ walletAddress: WALLET, needsKeySetup: false }, onWallet("0x1234"))).toEqual({
      type: "restore-key",
      walletAddress: WALLET,
    });
  });

  test("a key this browser saved for the wallet but the wallet does not have is asked for their recovery key", () => {
    expect(walletStep({ walletAddress: WALLET, needsKeySetup: false }, { address: WALLET, onWallet: false })).toEqual({
      type: "restore-key",
      walletAddress: WALLET,
    });
  });

  test("a setup that stopped after this browser saved its key is finished with that key", () => {
    expect(walletStep({ walletAddress: WALLET, needsKeySetup: true }, { address: WALLET, onWallet: false })).toEqual({
      type: "key-setup",
      walletAddress: WALLET,
    });
  });

  test("a new wallet this browser started and the account already uses is finished, not sent to recovery", () => {
    expect(walletStep({ walletAddress: WALLET, needsKeySetup: false }, onWallet("0x1234"), WALLET)).toEqual({
      type: "wallet-setup",
    });
    expect(walletStep({ walletAddress: WALLET, needsKeySetup: false }, null, WALLET)).toEqual({ type: "wallet-setup" });
  });

  test("a new wallet this browser started that the account does not use changes nothing", () => {
    expect(walletStep({ walletAddress: WALLET, needsKeySetup: false }, null, "0x1234")).toEqual({
      type: "restore-key",
      walletAddress: WALLET,
    });
    expect(walletStep({ walletAddress: WALLET, needsKeySetup: false }, onWallet(WALLET), "0x1234")).toEqual({ type: "finish" });
  });

  test("a wallet that still has the platform's provisioning key needs the user's own key first (a provisioned user)", () => {
    expect(walletStep({ walletAddress: WALLET, needsKeySetup: true }, null)).toEqual({
      type: "key-setup",
      walletAddress: WALLET,
    });
  });
});

describe("checking the wallet step", () => {
  const step = (over: Parameters<typeof testWallet>[0]) => checkWalletStep(testWallet(over).wallet).then((s) => s.type);

  test("is finished only when the chain says this browser's key is on the wallet", async () => {
    expect(await step({})).toBe("finish");
    expect(await step({ owner: async () => false })).toBe("restore-key");
  });

  test("a failed chain check does not count against the key", async () => {
    expect(await step({ owner: async () => { throw new Error("rpc down"); } })).toBe("finish");
  });

  test("fails when the account cannot be read", async () => {
    await expect(step({ account: async () => { throw new Error("down"); } })).rejects.toThrow("down");
  });

  test("a wallet this browser started and the account already uses is finished", async () => {
    expect(await step({ stored: null, pending: testOwner(), account: async () => ({ walletAddress: TEST_WALLET, needsKeySetup: false }) })).toBe("wallet-setup");
  });
});
