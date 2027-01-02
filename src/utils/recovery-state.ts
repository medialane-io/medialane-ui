import { useSyncExternalStore } from "react";
import { normalizeWalletAddress } from "@medialane/sdk/starknet";

const KEY_SAVED_EVENT = "medialane-recovery-key-saved";

export type RecoveryState = "unknown" | "ready" | "missing";

export interface RecoveryInput {
  devices: number | null;
  guardians: number | null;
  keySaved: boolean;
}

const storageKey = (address: string): string => `medialane.recovery.key-saved.v1:${normalizeWalletAddress(address)}`;

/** An account can be recovered when its key was saved, a second device can sign, or it has a guardian. */
export function recoveryState({ devices, guardians, keySaved }: RecoveryInput): RecoveryState {
  if (keySaved || (devices ?? 0) >= 2 || (guardians ?? 0) > 0) return "ready";
  if (devices === null || guardians === null) return "unknown";
  return "missing";
}

export function loadRecoveryKeySaved(address: string): boolean {
  try {
    return localStorage.getItem(storageKey(address)) === "1";
  } catch {
    return false;
  }
}

export function saveRecoveryKeySaved(address: string): void {
  try {
    localStorage.setItem(storageKey(address), "1");
    window.dispatchEvent(new Event(KEY_SAVED_EVENT));
  } catch {
    return;
  }
}

function onKeySaved(listener: () => void): () => void {
  window.addEventListener(KEY_SAVED_EVENT, listener);
  return () => window.removeEventListener(KEY_SAVED_EVENT, listener);
}

/** Whether this browser has shown the wallet's recovery key, kept up to date on the page. */
export const useRecoveryKeySaved = (address: string | null): boolean =>
  useSyncExternalStore(onKeySaved, () => address !== null && loadRecoveryKeySaved(address), () => false);
