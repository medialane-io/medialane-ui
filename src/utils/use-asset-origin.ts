"use client";

import useSWR, { useSWRConfig } from "swr";
import { normalizeAddress } from "@medialane/sdk";
import type { AssetArrival, AssetOrigin } from "@medialane/sdk/starknet";
import { useMedialaneApp } from "../components/medialane-app.js";

interface TokenRef {
  contractAddress: string;
  tokenId: string;
}

const NONE: ReadonlyMap<string, AssetOrigin> = new Map();

export function originKey(token: TokenRef): string {
  return `${normalizeAddress("STARKNET", token.contractAddress)}:${token.tokenId}`;
}

const itemKey = (key: string) => `asset-origin-item:${key}`;

/** One asset's origin, plus how it reached `holder` when one is given. */
export function useAssetOrigin(token: TokenRef | null, opts: { holder?: string | null } = {}) {
  const { getClient } = useMedialaneApp();
  const holder = opts.holder ?? null;
  const { data, isLoading } = useSWR(
    token ? ["asset-origin", originKey(token), holder ?? ""] : null,
    () => getClient().api.chainReads.assetOrigin(token!.contractAddress, token!.tokenId, holder ? { holder } : undefined),
    { shouldRetryOnError: false, revalidateOnFocus: false },
  );
  return { origin: data?.origin ?? null, arrival: (data?.arrival ?? null) as AssetArrival | null, isLoading };
}

/** Origins for a list of assets. Each origin is kept once in the SWR cache, so a longer list only fetches what is new. */
export function useAssetOrigins(tokens: ReadonlyArray<TokenRef>) {
  const { getClient } = useMedialaneApp();
  const { cache } = useSWRConfig();
  const keys = tokens.map(originKey);
  const cached = (key: string) => (cache.get(itemKey(key)) as { data?: AssetOrigin | null } | undefined)?.data;

  const { data, isLoading } = useSWR(
    keys.length > 0 ? ["asset-origins", ...keys] : null,
    async () => {
      const missing = tokens.filter((t) => cached(originKey(t)) === undefined);
      if (missing.length > 0) {
        // Origins only add detail to a list; an unreachable read leaves them out and is tried again next time.
        const found = await getClient()
          .api.chainReads.assetOrigins(missing.map((t) => ({ contract: t.contractAddress, tokenId: t.tokenId })))
          .catch(() => null);
        if (found) missing.forEach((t, i) => cache.set(itemKey(originKey(t)), { data: found[i] ?? null }));
      }
      const origins = new Map<string, AssetOrigin>();
      for (const key of keys) {
        const origin = cached(key);
        if (origin) origins.set(key, origin);
      }
      return origins;
    },
    { keepPreviousData: true, shouldRetryOnError: false, revalidateOnFocus: false },
  );
  return { origins: (data ?? NONE) as ReadonlyMap<string, AssetOrigin>, isLoading };
}
