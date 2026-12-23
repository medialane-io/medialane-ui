"use client";

import { useEffect, useState } from "react";
import type { MediaWallet } from "@medialane/sdk/starknet";
import { loadRecoveryKeySaved, recoveryState, type RecoveryState } from "./recovery-state.js";

export interface WalletSecurity {
  devices: number | null;
  recovery: RecoveryState;
}

const UNKNOWN = { devices: null, guardians: null, keySaved: false } as const;

/** How many devices can sign for the account, and whether it can be recovered. Read from the chain. */
export function useWalletSecurity(address: string | null, wallet: Pick<MediaWallet, "getOwners" | "getGuardians">): WalletSecurity {
  const [state, setState] = useState<{ devices: number | null; guardians: number | null; keySaved: boolean }>(UNKNOWN);

  useEffect(() => {
    setState(UNKNOWN);
    if (!address) return;
    let cancelled = false;
    const update = (next: Partial<typeof state>) => {
      if (!cancelled) setState((current) => ({ ...current, ...next }));
    };
    update({ keySaved: loadRecoveryKeySaved(address) });
    wallet.getOwners(address).then((owners) => update({ devices: owners.length })).catch(() => {});
    wallet.getGuardians(address).then((guardians) => update({ guardians: guardians.length })).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [address, wallet]);

  return { devices: state.devices, recovery: recoveryState(state) };
}
