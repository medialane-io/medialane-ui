"use client";

import useSWR from "swr";
import type { ApiPassport, ApiPassportCollection, ApiPassportHolder } from "@medialane/sdk";
import { passportHeld, passportIsComplete, passportProgress, readPassport, readPassportCollection, type MedialaneClient } from "@medialane/sdk/starknet";
import { useMedialaneClient } from "./use-medialane-client.js";

const quiet = { shouldRetryOnError: false } as const;
const NONE: ApiPassport[] = [];

/** The passports an address has. */
export function useHeldPassports(holder: string | null) {
  const client = useMedialaneClient();
  const { data, error, isLoading, mutate } = useSWR(holder ? ["passports-held", holder] : null, () => client.api.passports.list({ holder: holder!, limit: 100 }), quiet);
  return { passports: data?.data ?? NONE, isLoading, error, mutate };
}

export function useCreatedPassports(creator: string | null) {
  const client = useMedialaneClient();
  const { data, error, isLoading } = useSWR(creator ? ["passports-created", creator] : null, () => client.api.passports.list({ creator: creator!, limit: 100 }), quiet);
  return { passports: data?.data ?? NONE, isLoading, error };
}

/** Passports whose name has `text` in it, the newest first; or the one whose address or link it is. */
export function useFindPassports(text: string) {
  const client = useMedialaneClient();
  const query = text.trim();
  const contract = query.match(/0x[0-9a-fA-F]{40,64}/)?.[0];
  const { data, error, isLoading, mutate } = useSWR(
    ["passports-find", contract ?? query.toLowerCase()],
    async () => {
      if (!contract) return (await client.api.passports.list({ ...(query && { query }), limit: 24 })).data;
      const passport = await client.api.passports.find(contract);
      return passport ? [passport] : [];
    },
    { ...quiet, keepPreviousData: true },
  );
  return { passports: data ?? NONE, isLoading, error, mutate };
}

export function usePassport(contract: string, holder: string | null = null) {
  const client = useMedialaneClient();
  const { data, error, isLoading, mutate } = useSWR(["passport", contract, holder], () => client.api.passports.find(contract, holder ? { holder } : {}), quiet);
  return { passport: data ?? null, isLoading, error, mutate };
}

/** Collections that are not indexed, with the name their contract gives. */
export function useNamedCollections(collections: readonly ApiPassportCollection[]): ApiPassportCollection[] {
  const client = useMedialaneClient();
  const unknown = collections.filter((collection) => !collection.service).map((collection) => collection.contractAddress);
  const { data } = useSWR(
    unknown.length > 0 ? ["collection-names", ...unknown] : null,
    async () => new Map(await Promise.all(unknown.map(async (address) => [address, (await readPassportCollection(client.provider, address))?.name ?? null] as const))),
    { ...quiet, keepPreviousData: true },
  );
  return collections.map((collection) => ({ ...collection, name: collection.name ?? data?.get(collection.contractAddress) ?? null }));
}

const HOLDERS = 20;

/** One page of a passport's holders, the newest first. */
export function usePassportHolders(contract: string, page = 1) {
  const client = useMedialaneClient();
  const { data, isLoading } = useSWR(["passport-holders", contract, page], () => client.api.passports.holders(contract, { page, limit: HOLDERS }), quiet);
  return { holders: data?.data ?? ([] as ApiPassportHolder[]), total: data?.meta?.total ?? null, pages: Math.ceil((data?.meta?.total ?? 0) / HOLDERS), isLoading };
}

/** How many NFTs of the passport's collections an address holds, from the contract; null until it is known. */
export function usePassportProgress(contract: string, address: string) {
  const client = useMedialaneClient();
  const { data } = useSWR(["passport-progress", contract, address], () => passportProgress(client.provider, contract, address), quiet);
  return data ?? null;
}

export interface PassportLive {
  goal: number;
  /** In the contract's order. */
  collections: string[];
  /** How many NFTs of each collection the address holds. */
  held: number[];
  hasPassport: boolean;
  complete: boolean;
}

/** One address's passport as the contract has it now. */
export async function readPassportLive(provider: MedialaneClient["provider"], contract: string, address: string): Promise<PassportLive> {
  const { goal, collections } = await readPassport(provider, contract);
  const [[passports, ...held], complete] = await Promise.all([passportHeld(provider, [contract, ...collections], address), passportIsComplete(provider, contract, address)]);
  return { goal, collections, held, hasPassport: passports! > 0, complete };
}

const LIVE_INTERVAL = 10_000;

export function usePassportLive(contract: string, address: string | null) {
  const client = useMedialaneClient();
  const { data, error, mutate } = useSWR(
    address ? ["passport-live", contract, address] : null,
    () => readPassportLive(client.provider, contract, address!),
    { refreshInterval: LIVE_INTERVAL },
  );
  return { live: data ?? null, error, mutate };
}

const PAGE = 100;
const CHECKS = 5;

/** Every holder whose passport is complete. The contract confirms each one, because the list decides who gets something. */
export async function completePassportHolders(client: Pick<MedialaneClient, "provider" | "api">, contract: string): Promise<string[]> {
  const candidates: string[] = [];
  for (let page = 1; ; page++) {
    const { data, meta } = await client.api.passports.holders(contract, { page, limit: PAGE });
    candidates.push(...data.map((holder) => holder.address));
    if (data.length === 0 || page * PAGE >= (meta?.total ?? 0)) break;
  }
  const unique = [...new Set(candidates)];
  const complete: string[] = [];
  for (let i = 0; i < unique.length; i += CHECKS) {
    const batch = unique.slice(i, i + CHECKS);
    const answers = await Promise.all(batch.map((address) => passportIsComplete(client.provider, contract, address)));
    complete.push(...batch.filter((_, j) => answers[j]));
  }
  return complete;
}
