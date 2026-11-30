import {
  STARKNET_COLLECTION_721_CONTRACT,
  STARKNET_COLLECTION_1155_CONTRACT,
  STARKNET_MARKETPLACE_721_CONTRACT,
  STARKNET_MARKETPLACE_1155_CONTRACT,
} from "@medialane/sdk";
import { MedialaneClient } from "@medialane/sdk/starknet";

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
