"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { assertTransactionSucceeded, type MedialaneClient, type ReceiptLike } from "@medialane/sdk/starknet";
import type { TransactionPhase } from "./use-transaction.js";

export interface SentTransaction {
  txHash: string;
  receipt: ReceiptLike;
}

const isReverted = (err: unknown) => err instanceof Error && err.message.includes("reverted onchain");

/**
 * For work that takes more than one transaction or call: sends the first transaction once. When a
 * later step fails, running again with the same `key` picks up the transaction already sent instead
 * of sending another. A reverted transaction made nothing, so it is sent again. Once the whole
 * action succeeds it is forgotten. `finishKey` is the key of confirmed work that still has steps left.
 */
export function useSentOnce(phase: TransactionPhase) {
  const sent = useRef<{ key: string; txHash: string } | null>(null);
  const [finishKey, setFinishKey] = useState<string | null>(null);

  const sendOnce = useCallback(
    async (provider: MedialaneClient["provider"], key: string, send: () => Promise<{ txHash: string }>): Promise<SentTransaction> => {
      if (sent.current?.key !== key) {
        const { txHash } = await send();
        sent.current = { key, txHash };
        setFinishKey(null);
      }
      const { txHash } = sent.current;
      try {
        const receipt = await assertTransactionSucceeded(provider, txHash);
        setFinishKey(key);
        return { txHash, receipt };
      } catch (err) {
        if (isReverted(err)) sent.current = null;
        throw err;
      }
    },
    [],
  );

  useEffect(() => {
    if (phase !== "success") return;
    sent.current = null;
    setFinishKey(null);
  }, [phase]);

  return { sendOnce, finishKey };
}
