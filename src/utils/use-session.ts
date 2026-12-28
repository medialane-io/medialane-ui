"use client";

import useSWR, { mutate } from "swr";
import type { ApiSession } from "@medialane/sdk";
import type { EmailStatus } from "./settings-status.js";

const SESSION_KEY = "/api/session";

let lastEmail: string | null = null;

export async function fetchSession(): Promise<ApiSession | null> {
  const res = await fetch(SESSION_KEY, { cache: "no-store" });
  if (!res.ok) throw new Error("Session check failed");
  const session = (await res.json()) as ApiSession | null;
  lastEmail = session?.email ?? null;
  return session;
}

export const sessionEmail = (): string | null => lastEmail;

export function useSession(): { session: ApiSession | null; isLoading: boolean } {
  const { data, isLoading } = useSWR(SESSION_KEY, fetchSession, {
    shouldRetryOnError: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
  });
  return { session: data ?? null, isLoading: data === undefined && isLoading };
}

export const refreshSession = () => mutate(SESSION_KEY);

/** The signed-in account's email and whether it is verified. Null while loading or signed out. */
export function useSessionEmail(): EmailStatus | null {
  const { session } = useSession();
  if (!session?.email) return null;
  return { email: session.email, verified: !session.emailDeadline, deadline: session.emailDeadline };
}
