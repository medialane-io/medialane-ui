"use client";

import useSWR from "swr";
import { useMedialaneApp } from "../components/medialane-app.js";
import { useMedialaneClient } from "./use-medialane-client.js";

export function useMyUsernameClaim() {
  const client = useMedialaneClient();
  const { walletAddress, signedIn } = useMedialaneApp();

  const { data, error, isLoading, mutate } = useSWR(
    walletAddress && signedIn ? ["username-claim-me", walletAddress] : null,
    () => client.api.creators.myUsernameClaim(),
    { shouldRetryOnError: false },
  );

  return { username: data?.username ?? null, claim: data?.claim ?? null, isLoading, error, mutate };
}
