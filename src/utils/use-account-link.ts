"use client";

import { useRef, useState } from "react";
import { MedialaneApiError } from "@medialane/sdk";
import { finishAccountLink, prepareAccountLink, requestAccountLink, type CreatedOwner, type LinkWindow } from "@medialane/sdk/starknet";
import { msg } from "../i18n/translate.js";
import type { AppWallet } from "./app-wallet.js";
import { describeError } from "./describe-error.js";
import { detectPasskeySupport } from "./passkey-support.js";
import { refreshSession } from "./use-session.js";
import { describeWalletFailure, isPasskeyCancelled } from "./wallet-failure.js";

/** An app that holds people's wallets and can approve this one. */
export interface LinkSource {
  name: string;
  /** Its approval page. */
  url: string;
  /** Every address that page may run on. */
  origins: readonly string[];
}

export type AccountLinkState = "idle" | "preparing" | "ready" | "waiting" | "finishing";

const WINDOW_NAME = "medialane-link";
const WINDOW_SIZE = "popup,width=480,height=760";

const REFUSED: Record<string, string> = {
  wallet_on_another_account: msg("This wallet is already on another account here. Sign in with that account's email."),
  wallet_already_attached: msg("This account already uses a different wallet here."),
};

async function explain(err: unknown): Promise<string> {
  if (isPasskeyCancelled(err)) return describeWalletFailure(err, await detectPasskeySupport()).message;
  const code = err instanceof MedialaneApiError ? (err.details as { error?: string } | undefined)?.error : undefined;
  return (code && REFUSED[code]) || describeError(err).message;
}

/** Uses a wallet from another Medialane app here. Nothing is saved as this browser's wallet until it is approved and linked. */
export function useAccountLink(wallet: AppWallet, from: LinkSource, { replace, onLinked }: { replace?: boolean; onLinked: () => void }) {
  const { ownerStore, passkeyOwner, mediaWallet, getClient } = wallet;
  const key = useRef<CreatedOwner | null>(null);
  const [state, setState] = useState<AccountLinkState>("idle");
  const [error, setError] = useState<string | null>(null);

  const prepare = async () => {
    setError(null);
    setState("preparing");
    try {
      key.current = await prepareAccountLink(ownerStore, passkeyOwner);
      setState("ready");
    } catch (err) {
      setError(await explain(err));
      setState("idle");
    }
  };

  const ask = async () => {
    if (!key.current) return;
    setError(null);
    const popup = window.open(from.url, WINDOW_NAME, WINDOW_SIZE) as LinkWindow | null;
    if (!popup) {
      setError(msg("The browser blocked the window. Allow pop-ups for this page, then try again."));
      return;
    }
    setState("waiting");
    try {
      const address = await requestAccountLink({ host: window, popup, origins: from.origins, publicKey: key.current.sealed.ownerPubKey }).finally(() => popup.close());
      setState("finishing");
      const { api } = getClient();
      await finishAccountLink(api, key.current, address, {
        store: ownerStore,
        isOwnerOf: mediaWallet.isOwnerOf,
        nonceFor: api.account.signInNonce,
        replace,
      });
      await refreshSession();
      onLinked();
    } catch (err) {
      setError(await explain(err));
      setState("ready");
    }
  };

  return { state, error, prepare: () => void prepare(), ask: () => void ask() };
}
