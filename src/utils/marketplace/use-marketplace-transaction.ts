"use client";

import { useCallback } from "react";
import { useSWRConfig } from "swr";
import { isBusyPhase, useTransaction } from "../use-transaction.js";
import { useMedialaneClient } from "../use-medialane-client.js";
import { QUERY_PREFIX } from "../query-keys.js";
import type { MarketplaceContext } from "./intents.js";

const MARKETPLACE_PREFIXES = [
  QUERY_PREFIX.order,
  QUERY_PREFIX.listings,
  QUERY_PREFIX.userOrders,
  QUERY_PREFIX.token,
  QUERY_PREFIX.tokensOwned,
  QUERY_PREFIX.counterOffers,
].map((prefix) => `${prefix}-`);

export function isMarketplaceKey(key: unknown): boolean {
  if (typeof key !== "string") return false;
  return key.includes(`"op":"${QUERY_PREFIX.orders}"`) || MARKETPLACE_PREFIXES.some((prefix) => key.startsWith(prefix));
}

function useInvalidateMarketplace(): () => void {
  const { mutate } = useSWRConfig();
  return useCallback(() => {
    void mutate(isMarketplaceKey);
  }, [mutate]);
}

type TransactionHook = () => Pick<ReturnType<typeof useTransaction>, "phase" | "txHash" | "error" | "retryable" | "run" | "reset">;

export function useMarketplaceTransaction(useTx: TransactionHook = useTransaction) {
  const tx = useTx();
  const client = useMedialaneClient();
  const invalidate = useInvalidateMarketplace();
  const { run } = tx;

  const start = useCallback(
    async (work: (ctx: MarketplaceContext) => Promise<unknown>): Promise<boolean> => {
      const ok = await run(async (signer) => {
        await work({ client, signer });
      });
      invalidate();
      return ok;
    },
    [run, client, invalidate],
  );

  return {
    phase: tx.phase,
    busy: isBusyPhase(tx.phase),
    txHash: tx.txHash,
    error: tx.error,
    retryable: tx.retryable,
    failedAfterSubmit: tx.phase === "error" && tx.txHash !== null,
    start,
    reset: tx.reset,
  };
}
