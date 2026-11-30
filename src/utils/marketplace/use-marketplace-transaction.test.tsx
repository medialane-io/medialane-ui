import { expect, test } from "bun:test";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import useSWR, { SWRConfig } from "swr";
import { MedialaneAppProvider } from "../../components/medialane-app.js";
import type { TransactionPhase } from "../use-transaction.js";
import { QUERY_PREFIX } from "../query-keys.js";
import { isMarketplaceKey, useMarketplaceTransaction } from "./use-marketplace-transaction.js";

const signer = {
  address: "0xabc",
  signTypedData: async () => ["0xr", "0xs"],
  execute: async () => ({ txHash: "0xtx" }),
};

function useFakeTransaction() {
  const [state, setState] = useState<{ phase: TransactionPhase; txHash: string | null; error: string | null }>({ phase: "idle", txHash: null, error: null });
  return {
    ...state,
    retryable: true,
    run: async (work: (s: typeof signer) => Promise<void>) => {
      let txHash: string | null = null;
      setState({ phase: "preparing", txHash, error: null });
      const tracked = {
        ...signer,
        execute: async () => {
          txHash = "0xtx";
          setState({ phase: "confirming", txHash, error: null });
          return { txHash };
        },
      };
      try {
        await work(tracked);
        setState({ phase: "success", txHash, error: null });
        return true;
      } catch (err) {
        setState({ phase: "error", txHash, error: (err as Error).message });
        return false;
      }
    },
    reset: () => setState({ phase: "idle", txHash: null, error: null }),
  };
}

const fetches: Record<string, number> = {};
const LISTING_KEY = `${QUERY_PREFIX.listings}-x`;
const PROFILE_KEY = "profile-0xabc";

function useHarness() {
  useSWR(LISTING_KEY, () => (fetches[LISTING_KEY] = (fetches[LISTING_KEY] ?? 0) + 1));
  useSWR(PROFILE_KEY, () => (fetches[PROFILE_KEY] = (fetches[PROFILE_KEY] ?? 0) + 1));
  return useMarketplaceTransaction(useFakeTransaction);
}

function wrapper({ children }: { children: ReactNode }) {
  return (
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MedialaneAppProvider value={{ getClient: () => ({ api: {} }) as never, getSigner: () => signer, walletAddress: signer.address, onRequireWallet: () => {} }}>
        {children}
      </MedialaneAppProvider>
    </SWRConfig>
  );
}

const render = () => renderHook(useHarness, { wrapper });

test("busy while work runs, success after", async () => {
  const { result } = render();
  let finish!: () => void;
  let started!: Promise<boolean>;
  await act(async () => {
    started = result.current.start(async (ctx) => {
      await ctx.signer.execute([]);
      await new Promise<void>((r) => { finish = r; });
    });
    await Promise.resolve();
  });
  expect(result.current.busy).toBe(true);
  await act(async () => {
    finish();
    expect(await started).toBe(true);
  });
  expect(result.current.phase).toBe("success");
  expect(result.current.busy).toBe(false);
  expect(result.current.txHash).toBe("0xtx");
});

test("work gets a client and the transaction's signer", async () => {
  const { result } = render();
  let seen: { client: unknown; signer: unknown } | null = null;
  await act(async () => {
    await result.current.start(async (ctx) => { seen = { client: ctx.client, signer: ctx.signer }; });
  });
  expect(seen!.client).toBeTruthy();
  expect((seen!.signer as typeof signer).address).toBe(signer.address);
});

test("marketplace data refetches after a successful run and after a failed one; other data does not", async () => {
  for (const key of Object.keys(fetches)) delete fetches[key];
  const { result } = render();
  await waitFor(() => expect(fetches[LISTING_KEY]).toBe(1));
  await act(async () => { await result.current.start(async () => {}); });
  await waitFor(() => expect(fetches[LISTING_KEY]).toBe(2));
  let ok = true;
  await act(async () => { ok = await result.current.start(async () => { throw new Error("no"); }); });
  expect(ok).toBe(false);
  await waitFor(() => expect(fetches[LISTING_KEY]).toBe(3));
  expect(fetches[PROFILE_KEY]).toBe(1);
  expect(result.current.phase).toBe("error");
  expect(result.current.error).toBe("no");
  expect(result.current.retryable).toBe(true);
});

test("the marketplace key matcher takes order and token keys, not others", () => {
  expect(isMarketplaceKey(`${QUERY_PREFIX.listings}-x`)).toBe(true);
  expect(isMarketplaceKey(`${QUERY_PREFIX.tokensOwned}-0xabc`)).toBe(true);
  expect(isMarketplaceKey("profile-0xabc")).toBe(false);
  expect(isMarketplaceKey(["array-key"])).toBe(false);
});

test("failedAfterSubmit is true only when the failure came after a transaction was sent", async () => {
  const { result } = render();
  await act(async () => { await result.current.start(async () => { throw new Error("prompt closed"); }); });
  expect(result.current.failedAfterSubmit).toBe(false);
  await act(async () => {
    await result.current.start(async (ctx) => { await ctx.signer.execute([]); throw new Error("reverted"); });
  });
  expect(result.current.failedAfterSubmit).toBe(true);
});

test("reset returns to idle with no error or hash", async () => {
  const { result } = render();
  await act(async () => { await result.current.start(async (ctx) => { await ctx.signer.execute([]); throw new Error("no"); }); });
  expect(result.current.txHash).toBe("0xtx");
  act(() => result.current.reset());
  expect(result.current.phase).toBe("idle");
  expect(result.current.error).toBeNull();
  expect(result.current.txHash).toBeNull();
});
