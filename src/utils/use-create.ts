"use client";

import type { ApiClient } from "@medialane/sdk";
import type { MedialaneClient } from "@medialane/sdk/starknet";
import { useMedialaneApp } from "../components/medialane-app.js";
import { invalidatePortfolioCache } from "./portfolio-cache.js";
import type { MedialaneSigner } from "./signer.js";
import { useImageUpload } from "./use-image-upload.js";
import { useSentOnce, type SentTransaction } from "./use-sent-once.js";
import { useTransaction } from "./use-transaction.js";

export interface CreateContext {
  signer: MedialaneSigner;
  client: MedialaneClient;
  api: ApiClient;
  owner: string;
  /** Sends a first transaction that a retry with the same key must not send again. */
  sendOnce: (key: string, send: () => Promise<{ txHash: string }>) => Promise<SentTransaction>;
}

/** What every creation form does around its own steps: check the picture and the wallet, sign in, run, and refresh the portfolio. */
export function useCreate() {
  const app = useMedialaneApp();
  const owner = app.walletAddress;
  const tx = useTransaction();
  const upload = useImageUpload();
  const { sendOnce, finishKey } = useSentOnce(tx.phase);

  const create = (work: (context: CreateContext) => Promise<void>, imageRequired?: string) => {
    if (!upload.confirm(imageRequired)) return;
    if (!owner) return;
    void tx.run(async (signer) => {
      await app.ensureSignedIn?.();
      const client = app.getClient();
      await work({ signer, client, api: client.api, owner, sendOnce: (key, send) => sendOnce(client.provider, key, send) });
      invalidatePortfolioCache(owner);
    });
  };

  const reset = () => {
    tx.reset();
    upload.clear();
  };

  return { owner, tx, upload, create, reset, busy: tx.phase !== "idle" || upload.uploading, finishKey: tx.phase === "idle" ? finishKey : null };
}

export type CreateFlow = ReturnType<typeof useCreate>;
