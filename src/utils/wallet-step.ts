import { mutate } from "swr";
import { normalizeWalletAddress } from "@medialane/sdk/starknet";
import type { AppWallet } from "./app-wallet.js";

/** What a signed-in account still has to do before its wallet works on this browser. */
export type WalletStep =
  | { type: "finish" }
  | { type: "wallet-setup" }
  | { type: "key-setup"; walletAddress: string }
  | { type: "restore-key"; walletAddress: string };

export function walletStep(
  wallet: { walletAddress: string; needsKeySetup: boolean } | null,
  localOwner: { address: string; onWallet: boolean } | null,
  pendingAddress: string | null = null,
): WalletStep {
  if (!wallet) return { type: "wallet-setup" };
  if (wallet.needsKeySetup) return { type: "key-setup", walletAddress: wallet.walletAddress };
  const isThisWallet = (address: string) => normalizeWalletAddress(address) === normalizeWalletAddress(wallet.walletAddress);
  if (localOwner !== null && localOwner.onWallet && isThisWallet(localOwner.address)) return { type: "finish" };
  if (pendingAddress !== null && isThisWallet(pendingAddress)) return { type: "wallet-setup" };
  return { type: "restore-key", walletAddress: wallet.walletAddress };
}

/**
 * Asks the backend for the account's wallet and the chain whether this browser's key is on it.
 * Only a definite answer from the chain counts against the key; a failed check does not.
 */
export async function checkWalletStep({ getClient, ownerStore, mediaWallet }: AppWallet): Promise<WalletStep> {
  const wallet = await getClient().api.account.sessionWallet();
  const local = ownerStore.load();
  const pending = ownerStore.loadReplacement()?.address ?? null;
  if (!wallet || !local) return walletStep(wallet, local ? { address: local.address, onWallet: false } : null, pending);
  const forThisWallet = normalizeWalletAddress(local.address) === normalizeWalletAddress(wallet.walletAddress);
  const onWallet = forThisWallet && !wallet.needsKeySetup ? await mediaWallet.isOwnerOf(wallet.walletAddress, local.ownerPubKey).catch(() => true) : false;
  return walletStep(wallet, { address: local.address, onWallet }, pending);
}

export const WALLET_STEP_KEY = "wallet-step";

export const refreshWalletStep = () =>
  mutate((key) => Array.isArray(key) && key[0] === WALLET_STEP_KEY, undefined, { revalidate: true });
