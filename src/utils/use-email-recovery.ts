"use client";

import { useEffect, useState } from "react";
import type { WalletRecovery } from "@medialane/sdk";
import { computeOwnerGuid, finishSessionRecovery, startSessionRecovery } from "@medialane/sdk/starknet";
import type { AppWallet } from "./app-wallet.js";
import { detectPasskeySupport } from "./passkey-support.js";
import { useSession } from "./use-session.js";
import { describeWalletFailure, isPasskeyCancelled } from "./wallet-failure.js";

const DAY_SECONDS = 86_400;

/** Whether the recovery under way adds the key this browser made for it. */
function startedHere(status: WalletRecovery, { ownerStore }: AppWallet): boolean {
  const pending = ownerStore.loadRecovery();
  return (
    status.state !== "none" &&
    status.newOwnerGuid !== null &&
    pending !== null &&
    BigInt(status.newOwnerGuid) === BigInt(computeOwnerGuid(pending.ownerPubKey))
  );
}

/** Links this browser to the signed-in account's wallet through its email, after a safety wait. */
export function useEmailRecovery(wallet: AppWallet, onRecovered: () => void) {
  const { ownerStore, passkeyOwner } = wallet;
  const address = useSession().session?.walletAddress;
  const [status, setStatus] = useState<WalletRecovery | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    wallet.getClient().api.account.walletRecovery().then(setStatus).catch(() => setStatus(null));
  }, [wallet]);

  const deps = {
    createOwnerKey: () => passkeyOwner.createOwnerKey(),
    loadRecovery: ownerStore.loadRecovery,
    saveRecovery: ownerStore.saveRecovery,
    clearRecovery: ownerStore.clearRecovery,
    saveOwner: ownerStore.save,
  };

  const run = async (action: (address: string) => Promise<void>) => {
    if (!address) return;
    setBusy(true);
    setError(null);
    try {
      await action(address);
    } catch (err) {
      setError(describeWalletFailure(err, isPasskeyCancelled(err) ? await detectPasskeySupport() : "unknown").message);
    } finally {
      setBusy(false);
    }
  };

  return {
    /** Undefined while it loads, null when it could not be read. */
    status,
    mine: !!status && startedHere(status, wallet),
    waitDays: Math.round((status?.securityPeriod ?? 0) / DAY_SECONDS),
    busy,
    error,
    start: () => void run(async (account) => setStatus(await startSessionRecovery(wallet.getClient().api, account, deps))),
    finish: () =>
      void run(async (account) => {
        await finishSessionRecovery(wallet.getClient().api, account, deps);
        onRecovered();
      }),
  };
}
