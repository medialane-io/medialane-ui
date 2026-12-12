"use client";

import useSWR from "swr";
import { normalizeAddress, type ApiDrop, type ApiDropListStatus, type ApiDropMint } from "@medialane/sdk";
import { dropClaimedBy, erc20Balance, type DropOnchain, type MedialaneClient } from "@medialane/sdk/starknet";
import { useMedialaneClient } from "./use-medialane-client.js";
import { DEFAULT_GATEWAY, ipfsToHttp } from "./ipfs.js";
import { gatewayChain } from "./ipfs-gateway-fallback.js";

const quiet = { shouldRetryOnError: false } as const;

export function useDrops( status: ApiDropListStatus) {
  const client = useMedialaneClient();
  const { data, error, isLoading } = useSWR(["drops", status], () => client.api.drops.list({ status, limit: 48 }), quiet);
  return { drops: data?.data ?? ([] as ApiDrop[]), isLoading, error };
}

export function useMyDrops( organizer: string | null) {
  const client = useMedialaneClient();
  const { data, error, isLoading } = useSWR(organizer ? ["my-drops", organizer] : null, () => client.api.drops.list({ organizer: organizer!, limit: 100 }), quiet);
  return { drops: data?.data ?? ([] as ApiDrop[]), isLoading, error };
}

export function useDrop( contract: string | null) {
  const client = useMedialaneClient();
  const { data, error, isLoading, mutate } = useSWR(contract ? ["drop", contract] : null, () => client.api.drops.find(contract!), { ...quiet, refreshInterval: 30_000 });
  return { drop: data ?? null, isLoading, error, mutate };
}

export function useDropMints( contract: string | null) {
  const client = useMedialaneClient();
  const { data, isLoading, mutate } = useSWR(contract ? ["drop-mints", contract] : null, () => client.api.drops.mints(contract!, { limit: 20 }), { ...quiet, refreshInterval: 30_000 });
  return { mints: data?.data ?? ([] as ApiDropMint[]), isLoading, mutate };
}

export function useDropFee(): number | null {
  const client = useMedialaneClient();
  const { data } = useSWR("drop-fee", () => client.api.drops.fee());
  return data?.launchpadBps ?? null;
}

/** Reads a JSON file of a drop's metadata folder from IPFS, trying each gateway in turn. */
export async function readDropFile<T = Record<string, unknown>>(uri: string, fetchImpl: typeof fetch = fetch): Promise<T | null> {
  const urls = uri.startsWith("ipfs://")
    ? gatewayChain(DEFAULT_GATEWAY).map((gateway) => ipfsToHttp(uri, { gateway, width: null }))
    : [ipfsToHttp(uri, { width: null })].filter(Boolean);
  for (const url of urls) {
    const res = await fetchImpl(url).catch(() => null);
    if (res?.ok) return ((await res.json().catch(() => null)) as T | null) ?? null;
  }
  return null;
}

export function useDropFile<T = Record<string, unknown>>(baseUri: string | null, name: string) {
  const { data } = useSWR(baseUri ? ["drop-file", baseUri, name] : null, () => readDropFile<T>(`${baseUri}${name}`), quiet);
  return data ?? null;
}

export interface DropChainState {
  drop: DropOnchain | null;
  claimed: bigint | null;
  balance: bigint | null;
}

export async function readDropState(
  client: MedialaneClient,
  contract: string,
  wallet: string | null,
): Promise<DropChainState> {
  const drop = await client.api.chainReads.dropState(contract);
  if (!drop) throw new Error("Drop not found");
  const [claimed, balance] = await Promise.all([
    wallet ? dropClaimedBy(client.provider, contract, wallet) : Promise.resolve(null),
    wallet && drop.price > 0n ? erc20Balance(client.provider, normalizeAddress("STARKNET", drop.paymentToken), normalizeAddress("STARKNET", wallet)) : Promise.resolve(null),
  ]);
  return { drop, claimed, balance };
}

export function useDropChain(
  contract: string | null,
  wallet: string | null,
) {
  const client = useMedialaneClient();
  const { data, mutate, error } = useSWR(
    contract ? ["drop-chain", contract, wallet] : null,
    () => readDropState(client, contract!, wallet),
  );
  return { ...(data ?? { drop: null, claimed: null, balance: null }), error, mutate };
}
