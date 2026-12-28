"use client";

import { useEffect, useMemo, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { isDeployed, normalizeWalletAddress, type SealedOwner, type StarknetVenueSigner } from "@medialane/sdk/starknet";
import type { AppWallet } from "./app-wallet.js";
import { useSession } from "./use-session.js";
import { keyNotUsable, walletStatus, type WalletStatus } from "./wallet-status.js";
import { checkWalletStep, WALLET_STEP_KEY } from "./wallet-step.js";

export interface WalletSession {
  /** The account's wallet, when this browser can sign for it. */
  address: string | null;
  hasWallet: boolean;
  /** Null while unknown. */
  isDeployed: boolean | null;
  signer: StarknetVenueSigner | null;
  status: WalletStatus;
}

function sessionOwner(sealed: SealedOwner | null, sessionWallet: string | null | undefined): SealedOwner | null {
  if (!sealed || !sessionWallet) return null;
  return normalizeWalletAddress(sealed.address) === normalizeWalletAddress(sessionWallet) ? sealed : null;
}

const WALLET_DEPLOYED_KEY = "wallet-deployed";

const quiet = { revalidateOnFocus: false, revalidateOnReconnect: false, shouldRetryOnError: false } as const;

const isDeployedKey = (key: unknown) => Array.isArray(key) && key[0] === WALLET_DEPLOYED_KEY;

/** The signed-in account's wallet on this browser. A saved key is used only when it belongs to that wallet. */
export function useWalletSession(wallet: AppWallet): WalletSession {
  const { ownerStore, mediaWallet, getClient } = wallet;
  const { session, isLoading } = useSession();
  const [stored, setStored] = useState<SealedOwner | null>(() => ownerStore.load());
  const { mutate } = useSWRConfig();

  useEffect(() => {
    const sync = () => setStored(ownerStore.load());
    sync();
    return ownerStore.onChange(() => {
      sync();
      void mutate(isDeployedKey);
    });
  }, [ownerStore, mutate]);

  const sealed = sessionOwner(stored, session?.walletAddress);

  const deployedCheck = useSWR(
    sealed ? [WALLET_DEPLOYED_KEY, sealed.address] : null,
    () => isDeployed(getClient().provider, sealed!.address),
    quiet,
  );
  const deployed = sealed && !deployedCheck.error ? deployedCheck.data ?? null : null;

  const checkKey = sealed && deployed === true ? [WALLET_STEP_KEY, sealed.address, sealed.ownerPubKey] : null;
  const check = useSWR(checkKey, () => checkWalletStep(wallet), quiet);
  const step = checkKey === null ? undefined : check.error ? null : check.data?.type;

  const usable = sealed !== null && !keyNotUsable(step) ? sealed : null;
  const signer = useMemo(() => (usable ? mediaWallet.signerFor(usable) : null), [mediaWallet, usable]);

  return {
    address: usable?.address ?? null,
    hasWallet: usable !== null,
    isDeployed: deployed,
    signer,
    status: walletStatus({
      sessionLoading: isLoading,
      signedIn: session !== null,
      sessionHasWallet: !!session?.walletAddress,
      keyHere: sealed !== null,
      isDeployed: deployed,
      step,
    }),
  };
}
