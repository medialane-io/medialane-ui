"use client";

import useSWR from "swr";
import useSWRInfinite from "swr/infinite";
import type { ApiToken } from "@medialane/sdk";
import { useMedialaneClient } from "./use-medialane-client.js";
import { QUERY_PREFIX, queryKeys } from "./query-keys.js";
import { isNotFound } from "./not-found.js";

const EMPTY_TOKENS: ApiToken[] = [];

export function useToken( contract: string | null, tokenId: string | null, initial?: ApiToken | null) {
  const client = useMedialaneClient();

  const { data, error, isLoading, mutate } = useSWR(
    contract && tokenId ? queryKeys.token(contract, tokenId) : null,
    () => client.api.tokens.get(contract!, tokenId!),
    { fallbackData: initial ?? undefined, shouldRetryOnError: (err) => !isNotFound(err) }
  );

  const token = data ?? null;
  const notFound = !token && isNotFound(error);

  return {
    token,
    isLoading: !token && !notFound && (isLoading || !!error),
    notFound,
    error: notFound ? undefined : error,
    mutate,
  };
}

export function useTokenBalance(
  contract: string | null,
  tokenId: string | null,
  owner: string | null | undefined,
) {
  const client = useMedialaneClient();

  const { data, mutate } = useSWR(
    contract && tokenId && owner ? queryKeys.tokenBalance(contract, tokenId, owner) : null,
    () => client.api.tokens.balance(contract!, tokenId!, owner!)
  );

  return { amount: data?.amount ?? null, mutate };
}

export function useTokensByOwner(
  address: string | null,
  page = 1,
  limit = 20,
) {
  const client = useMedialaneClient();

  const { data, error, isLoading, mutate } = useSWR(
    address ? queryKeys.tokensOwned(address, page, limit) : null,
    () => client.api.tokens.ownedBy(address!, { page: page, limit: limit }),
    { revalidateOnMount: true }
  );

  return {
    tokens: data?.data ?? EMPTY_TOKENS,
    meta: data?.meta,
    isLoading,
    error,
    mutate,
  };
}

export function useOwnedTokens(address: string | null, limit = 20) {
  const client = useMedialaneClient();

  const { data, error, isLoading, isValidating, setSize, mutate } = useSWRInfinite(
    (index) => (address ? ([QUERY_PREFIX.tokensOwnedPages, address, limit, index + 1] as const) : null),
    ([, owner, pageSize, page]) => client.api.tokens.ownedBy(owner, { page, limit: pageSize }),
    { revalidateFirstPage: false, revalidateOnMount: true },
  );

  const tokens = data ? data.flatMap((page) => page.data) : EMPTY_TOKENS;
  const total = data?.[0]?.meta?.total ?? null;

  return {
    tokens,
    total,
    isLoading,
    isLoadingMore: isValidating,
    hasMore: total !== null && tokens.length < total,
    loadMore: () => void setSize((size) => size + 1),
    error,
    mutate,
  };
}

export function useTokenHistory( contract: string | null, tokenId: string | null) {
  const client = useMedialaneClient();

  const { data, error, isLoading } = useSWR(
    contract && tokenId ? queryKeys.tokenHistory(contract, tokenId) : null,
    () => client.api.tokens.history(contract!, tokenId!)
  );

  return { history: data?.data ?? [], isLoading, error };
}

