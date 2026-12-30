"use client";

import useSWR from "swr";
import type { ApiOwnSubscription, ApiSubscription } from "@medialane/sdk";
import { useMedialaneApp } from "../components/medialane-app.js";
import { useMedialaneClient } from "./use-medialane-client.js";

export const subscriptionHref = (id: string) => `/launchpad/subscriptions/${id}`;

export function useSubscription(id: string) {
  const client = useMedialaneClient();
  const { data, error, isLoading, mutate } = useSWR<ApiSubscription | null>(["subscription", id], () => client.api.subscriptions.find(id));
  return { subscription: data ?? null, isLoading, error, mutate };
}

export function useMySubscriptions() {
  const client = useMedialaneClient();
  const { walletAddress, signedIn } = useMedialaneApp();
  const { data, error, isLoading, mutate } = useSWR<ApiOwnSubscription[]>(
    walletAddress && signedIn ? ["my-subscriptions", walletAddress] : null,
    () => client.api.subscriptions.mine(),
  );
  return { subscriptions: data ?? [], isLoading, error, mutate };
}
