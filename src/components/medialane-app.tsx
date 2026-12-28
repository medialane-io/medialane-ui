"use client";

import { createContext, useContext, type ElementType, type ReactNode } from "react";
import { SWRConfig, type SWRConfiguration } from "swr";
import { LazyMotion } from "framer-motion";

const loadMotionFeatures = () => import("./motion-features.js").then((m) => m.default);
import type { MedialaneClient } from "@medialane/sdk/starknet";
import type { MedialaneSigner } from "../utils/signer.js";
import type { ApiToken } from "@medialane/sdk";
import type { ImageResolver } from "../utils/ipfs.js";

export type AssetRef = Pick<ApiToken, "chain" | "contractAddress" | "tokenId">;

export interface CompanionApp {
  title: string;
  description: string;
  icon: ElementType;
  origin: string;
}

export type ReportTarget =
  | { type: "TOKEN"; contract: string; tokenId: string; name?: string }
  | { type: "COLLECTION"; contract: string; name?: string }
  | { type: "CREATOR"; address: string; name?: string }
  | { type: "COMMENT"; commentId: string };

export interface MedialaneApp {
  getClient: () => MedialaneClient;
  getSigner: () => Promise<MedialaneSigner> | MedialaneSigner;
  walletAddress: string | null;
  walletLoading?: boolean;
  signedIn?: boolean;
  onRequireWallet: () => void;
  releaseSigner?: () => void;
  ensureSignedIn?: () => Promise<void>;
  connectLabel?: string;
  verifyEmailHref?: string;
  companion?: CompanionApp;
  resolveImage?: ImageResolver;
  /** Opens the app's wallet to add funds; without it, purchase dialogs show no Add funds link. */
  onTopUp?: () => void;
}

export const MedialaneAppContext = createContext<MedialaneApp | null>(null);

const statusOf = (err: unknown): number | null =>
  err && typeof err === "object" && "status" in err && typeof (err as { status: unknown }).status === "number"
    ? (err as { status: number }).status
    : null;

export const MEDIALANE_SWR_DEFAULTS = {
  revalidateOnFocus: false,
  onError: (err: unknown, _key: string, _config: unknown) => {
    if (statusOf(err) === 404) return;
    console.error("request failed", err);
  },
} satisfies SWRConfiguration;

export function MedialaneAppProvider({ value, children }: { value: MedialaneApp; children: ReactNode }) {
  return (
    <SWRConfig value={MEDIALANE_SWR_DEFAULTS}>
      <LazyMotion features={loadMotionFeatures}>
        <MedialaneAppContext.Provider value={value}>{children}</MedialaneAppContext.Provider>
      </LazyMotion>
    </SWRConfig>
  );
}

export function useMedialaneApp(): MedialaneApp {
  const app = useContext(MedialaneAppContext);
  if (!app) throw new Error("MedialaneAppProvider missing");
  return app;
}
