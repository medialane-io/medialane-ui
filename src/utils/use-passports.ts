"use client";

import useSWR from "swr";
import type { ApiPassport, ApiPassportHolder } from "@medialane/sdk";
import { passportHeldStamps, passportIsComplete, readPassport, type MedialaneClient } from "@medialane/sdk/starknet";
import { useMedialaneClient } from "./use-medialane-client.js";

const quiet = { shouldRetryOnError: false } as const;
const NONE: ApiPassport[] = [];

/** The passports an address has, each with the stamps it holds. */
export function useHeldPassports(holder: string | null) {
  const client = useMedialaneClient();
  const { data, error, isLoading, mutate } = useSWR(holder ? ["passports-held", holder] : null, () => client.api.passports.list({ holder: holder!, limit: 100 }), quiet);
  return { passports: data?.data ?? NONE, isLoading, error, mutate };
}

export function useOrganizedPassports(organizer: string | null) {
  const client = useMedialaneClient();
  const { data, error, isLoading } = useSWR(organizer ? ["passports-organized", organizer] : null, () => client.api.passports.list({ organizer: organizer!, limit: 100 }), quiet);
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

export function usePassportHolders(contract: string | null, page = 1) {
  const client = useMedialaneClient();
  const { data, isLoading, mutate } = useSWR(contract ? ["passport-holders", contract, page] : null, () => client.api.passports.holders(contract!, { page, limit: 50 }), quiet);
  return { holders: data?.data ?? ([] as ApiPassportHolder[]), meta: data?.meta ?? null, isLoading, mutate };
}

export interface PassportLive {
  required: number;
  /** In the contract's order. */
  stamps: string[];
  /** The stamps the address holds. */
  held: string[];
  hasPassport: boolean;
  complete: boolean;
}

/** One address's passport as the contract has it now. */
export async function readPassportLive(provider: MedialaneClient["provider"], contract: string, address: string): Promise<PassportLive> {
  const { required, stamps } = await readPassport(provider, contract);
  const [holds, complete] = await Promise.all([passportHeldStamps(provider, [contract, ...stamps], address), passportIsComplete(provider, contract, address)]);
  return { required, stamps, held: stamps.filter((_, i) => holds[i + 1]), hasPassport: holds[0]!, complete };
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
    if (data.length === 0 || page * PAGE >= meta.total) break;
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
