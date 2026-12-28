"use client";

import useSWR from "swr";
import type { ApiCoin } from "@medialane/sdk";
import { useMedialaneClient } from "./use-medialane-client.js";
import { isNotFound } from "./not-found.js";

export interface CoinsQuery {
  service?: string;
  sort?: string;
  creator?: string;
  page?: number;
  limit?: number;
}

export function useCoins(query: CoinsQuery | null = {}) {
  const client = useMedialaneClient();
  const { service, sort, creator, page = 1, limit = 24 } = query ?? {};

  const { data, error, isLoading, mutate } = useSWR(
    query ? ["coins", service ?? "", sort ?? "", creator ?? "", page, limit] : null,
    () => client.api.coins.list({ page, limit, service, sort, creator }),
  );

  return { coins: data?.data ?? [], counts: data?.meta?.counts, isLoading, error, mutate };
}

export function useCoinsByCreator(creator: string | null) {
  return useCoins(creator ? { creator, limit: 100 } : null);
}

export function useCoin(address: string | null) {
  const client = useMedialaneClient();

  const { data, error, isLoading, mutate } = useSWR<ApiCoin>(
    address ? ["coin", address] : null,
    () => client.api.coins.get(address!),
    { shouldRetryOnError: (err) => !isNotFound(err) },
  );

  const notFound = !data && isNotFound(error);
  return { coin: data ?? null, isLoading, notFound, error: notFound ? undefined : error, mutate };
}
