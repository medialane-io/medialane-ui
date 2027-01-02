import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { cleanup, render, waitFor } from "@testing-library/react";

const pushed: string[] = [];
let pathname = "/portfolio";
mock.module("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => pathname,
  useRouter: () => ({ push: (to: string) => void pushed.push(to), replace: () => {} }),
}));

const { SignedIn, testSession, testWallet } = await import("../../test-wallet.js");
const { OnboardingGate } = await import("./onboarding-gate.js");

const NO_WALLET = testSession({ walletAddress: null });
const realFetch = globalThis.fetch;
beforeEach(() => {
  pushed.length = 0;
  pathname = "/portfolio";
  globalThis.fetch = (async () => Response.json(NO_WALLET)) as never;
});
afterEach(() => {
  cleanup();
  globalThis.fetch = realFetch;
});

function gate({ session = NO_WALLET, deploying = false }: { session?: ReturnType<typeof testSession> | null; deploying?: boolean } = {}) {
  const { wallet } = testWallet({ media: { isDeploying: () => deploying } });
  return render(<SignedIn session={session} deployed><OnboardingGate wallet={wallet} except={["/airdrop"]} /></SignedIn>);
}
const settled = () => new Promise((resolve) => setTimeout(resolve, 30));

test("sends someone whose wallet needs setup to onboarding, once, and back afterwards", async () => {
  gate();
  await waitFor(() => expect(pushed).toEqual(["/onboarding?redirect_url=%2Fportfolio"]));
  await settled();
  expect(pushed).toHaveLength(1);
});

test("leaves the pages that set a wallet up themselves alone", async () => {
  for (const page of ["/connect", "/onboarding", "/airdrop", "/airdrop/claim"]) {
    pathname = page;
    gate();
    await settled();
    cleanup();
  }
  expect(pushed).toEqual([]);
  pathname = "/airdrops";
  gate();
  await waitFor(() => expect(pushed).toHaveLength(1));
});

test("waits while a setup is running, so the passkey is asked for once", async () => {
  gate({ deploying: true });
  await settled();
  expect(pushed).toEqual([]);
});

test("does nothing for a working wallet or for someone signed out", async () => {
  for (const session of [testSession(), null]) {
    globalThis.fetch = (async () => Response.json(session)) as never;
    gate({ session });
    await settled();
    cleanup();
  }
  expect(pushed).toEqual([]);
});
