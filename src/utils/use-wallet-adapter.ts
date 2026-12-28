"use client";

import { UserFacingError } from "@medialane/sdk";
import type { MedialaneApp } from "../components/medialane-app.js";
import type { AppWallet } from "./app-wallet.js";
import { useSession } from "./use-session.js";
import { useWalletSession } from "./use-wallet-session.js";
import { useT } from "../i18n/provider.js";

export type WalletAdapter = Required<Pick<MedialaneApp, "getClient" | "getSigner" | "releaseSigner" | "walletAddress" | "signedIn">>;

/** The Media Wallet part of `MedialaneAppProvider`'s value. */
export function useWalletAdapter(wallet: AppWallet): WalletAdapter {
  const t = useT();
  const { address, signer } = useWalletSession(wallet);
  const { session } = useSession();
  return {
    getClient: wallet.getClient,
    walletAddress: address,
    signedIn: session !== null,
    getSigner: () => {
      if (!signer) throw new UserFacingError(t("Refresh to continue."));
      return signer;
    },
    releaseSigner: () => {
      if (signer) wallet.mediaWallet.lock(signer.address);
    },
  };
}
