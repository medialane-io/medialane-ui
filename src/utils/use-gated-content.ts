"use client";

import useSWR from "swr";
import type { GatedContent, GatedContentState } from "../components/gated-content.js";
import { useMedialaneApp } from "../components/medialane-app.js";
import { useMedialaneClient } from "./use-medialane-client.js";

export function useGatedContent(contract: string | undefined): GatedContentState {
  const client = useMedialaneClient();
  const { walletAddress, signedIn } = useMedialaneApp();

  const { data, error, isLoading } = useSWR<GatedContent | "not_holder">(
    walletAddress && signedIn && contract ? ["gated-content", contract, walletAddress] : null,
    async () => (await client.api.collections.findGatedContent(contract!)) ?? "not_holder",
    { shouldRetryOnError: false },
  );

  if (!walletAddress) return { status: "signed_out" };
  if (isLoading) return { status: "loading" };
  if (error) return { status: "error" };
  if (data === "not_holder" || data === undefined) return { status: "not_holder" };
  return { status: "unlocked", content: data };
}
