"use client";

import { useCallback, useState } from "react";
import { assertTransactionSucceeded, syncTransactionBestEffort, type StarknetVenueSigner } from "@medialane/sdk/starknet";
import type { AppWallet } from "./app-wallet.js";
import { describeError } from "./describe-error.js";
import { useWalletSession } from "./use-wallet-session.js";

export type WalletWriteStatus = "idle" | "processing" | "confirming" | "success" | "error";

export interface WalletWrite {
  status: WalletWriteStatus;
  txHash: string | null;
  error: string | null;
  run: (execute: (signer: StarknetVenueSigner) => Promise<{ txHash: string } | void>) => Promise<void>;
  reset: () => void;
}

/** Signs and sends with the account's wallet. Success means the transaction went through onchain. */
export function useWalletWrite(wallet: AppWallet): WalletWrite {
  const { getClient, mediaWallet } = wallet;
  const { signer } = useWalletSession(wallet);
  const [status, setStatus] = useState<WalletWriteStatus>("idle");
  const [txHash, setTxHash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback<WalletWrite["run"]>(
    async (execute) => {
      if (!signer) return;
      setStatus("processing");
      setError(null);
      try {
        const result = await execute(signer);
        setStatus("confirming");
        if (result?.txHash) {
          setTxHash(result.txHash);
          await assertTransactionSucceeded(getClient().provider, result.txHash);
          await syncTransactionBestEffort(getClient(), result.txHash);
        }
        setStatus("success");
      } catch (err) {
        console.error("wallet action failed", err);
        setError(describeError(err).message);
        setStatus("error");
      } finally {
        mediaWallet.lock(signer.address);
      }
    },
    [signer, getClient, mediaWallet],
  );

  const reset = useCallback(() => {
    setStatus("idle");
    setTxHash(null);
    setError(null);
  }, []);

  return { status, txHash, error, run, reset };
}
