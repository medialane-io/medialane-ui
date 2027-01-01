"use client";

import { useCallback, useState } from "react";
import { SponsoredCallRejectedError, assertTransactionSucceeded, syncTransactionBestEffort, type ReceiptLike } from "@medialane/sdk/starknet";
import { useMedialaneApp } from "../components/medialane-app.js";
import type { MedialaneSigner } from "./signer.js";
import { describeError } from "./describe-error.js";
import { executeMayHaveSent } from "./transaction-outcome.js";

export type TransactionPhase = "idle" | "preparing" | "submitting" | "confirming" | "success" | "error";

export function isBusyPhase(phase: TransactionPhase): phase is "preparing" | "submitting" | "confirming" {
  return phase === "preparing" || phase === "submitting" || phase === "confirming";
}

export function useTransaction() {
  const app = useMedialaneApp();
  const [phase, setPhase] = useState<TransactionPhase>("idle");
  const [txHash, setTxHash] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ReceiptLike | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryable, setRetryable] = useState(true);
  const [maybeSent, setMaybeSent] = useState(false);

  const run = useCallback(
    async (work: (signer: MedialaneSigner) => Promise<void>): Promise<boolean> => {
      setPhase("preparing");
      setTxHash(null);
      setReceipt(null);
      setError(null);
      setRetryable(true);
      setMaybeSent(false);
      let hash: string | null = null;
      let executing = false;
      try {
        const signer = await app.getSigner();
        const tracked: MedialaneSigner = {
          address: signer.address,
          signTypedData: (data) => signer.signTypedData(data),
          execute: async (calls, opts) => {
            setPhase("submitting");
            executing = true;
            const result = await signer.execute(calls, opts);
            executing = false;
            hash = result.txHash;
            setTxHash(result.txHash);
            setPhase("confirming");
            return result;
          },
        };
        await work(tracked);
        if (hash) {
          const client = app.getClient();
          setReceipt(await assertTransactionSucceeded(client.provider, hash));
          await syncTransactionBestEffort(client, hash);
        }
        setPhase("success");
        return true;
      } catch (err) {
        if (err instanceof SponsoredCallRejectedError) {
          console.error("[medialane] transaction refused", {
            reference: err.requestId?.slice(0, 8),
            stage: err.stage,
            status: err.status,
            code: err.code,
            detail: err.detail,
          });
        }
        const notice = describeError(err);
        setError(notice.message);
        setRetryable(notice.retryable);
        setMaybeSent(hash !== null || (executing && executeMayHaveSent(err)));
        setPhase("error");
        return false;
      } finally {
        app.releaseSigner?.();
      }
    },
    [app],
  );

  const reset = useCallback(() => {
    setPhase("idle");
    setTxHash(null);
    setReceipt(null);
    setError(null);
    setRetryable(true);
    setMaybeSent(false);
  }, []);

  return {
    phase,
    txHash,
    receipt,
    error,
    retryable,
    /** After a failure: the transaction was sent, or may have been. Sending it again could do it twice. */
    maybeSent,
    run,
    reset,
  };
}
