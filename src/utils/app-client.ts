import { useMemo } from "react";
import {
  STARKNET_COLLECTION_721_CONTRACT,
  STARKNET_COLLECTION_1155_CONTRACT,
  STARKNET_MARKETPLACE_721_CONTRACT,
  STARKNET_MARKETPLACE_1155_CONTRACT,
} from "@medialane/sdk";
import { MedialaneClient } from "@medialane/sdk/starknet";
import { msg } from "../i18n/translate.js";
import { useT } from "../i18n/provider.js";

const DEFAULT_BACKEND_URL = "http://localhost:3001";

const onServer = () => typeof window === "undefined";

export function appBackendUrl(): string {
  return onServer() ? process.env.NEXT_PUBLIC_MEDIALANE_BACKEND_URL || DEFAULT_BACKEND_URL : `${window.location.origin}/api/proxy`;
}

export function appApiKey(): string {
  return onServer() ? process.env.MEDIALANE_API_KEY || "" : "";
}

export function medialaneConfig() {
  return {
    backendUrl: appBackendUrl(),
    apiKey: appApiKey() || undefined,
    marketplace721Contract: STARKNET_MARKETPLACE_721_CONTRACT,
    marketplace1155Contract: STARKNET_MARKETPLACE_1155_CONTRACT,
    collection721Contract: STARKNET_COLLECTION_721_CONTRACT,
    collection1155Contract: STARKNET_COLLECTION_1155_CONTRACT,
    chain: "STARKNET" as const,
    feeConfig: { enabled: true },
  };
}

export function createAppClient(): () => MedialaneClient {
  let client: MedialaneClient | null = null;
  return () => (client ??= new MedialaneClient(medialaneConfig()));
}

export const DURATION_OPTIONS = [
  { label: msg("1 Day"), seconds: 86400 },
  { label: msg("7 Days"), seconds: 604800 },
  { label: msg("30 Days"), seconds: 2592000 },
  { label: msg("6 Months"), seconds: 15552000 },
  { label: msg("1 Year"), seconds: 31536000 },
  { label: msg("2 Years"), seconds: 63072000 },
] as const;

export function useDurationOptions() {
  const t = useT();
  return useMemo(() => DURATION_OPTIONS.map((option) => ({ ...option, label: t(option.label) })), [t]);
}
