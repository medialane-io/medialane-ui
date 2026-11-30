import { expect, spyOn, test } from "bun:test";
import type { ReactNode } from "react";
import { act, render, renderHook, waitFor } from "@testing-library/react";
import useSWR, { SWRConfig } from "swr";
import type { MedialaneClient } from "@medialane/sdk/starknet";
import { MEDIALANE_SWR_DEFAULTS, MedialaneAppProvider, useMedialaneApp, type MedialaneApp } from "./medialane-app.js";

const app: MedialaneApp = {
  getClient: () => ({}) as MedialaneClient,
  getSigner: () => ({ address: "0xa", execute: async () => ({ txHash: "0x1" }), signTypedData: async () => [] }),
  walletAddress: "0xa",
  onRequireWallet: () => {},
};

test("useMedialaneApp returns the provided app", () => {
  const wrapper = ({ children }: { children: ReactNode }) => <MedialaneAppProvider value={app}>{children}</MedialaneAppProvider>;
  const { result } = renderHook(() => useMedialaneApp(), { wrapper });
  expect(result.current).toBe(app);
});

test("useMedialaneApp outside a provider throws", () => {
  expect(() => renderHook(() => useMedialaneApp())).toThrow("MedialaneAppProvider missing");
});

test("hooks under the provider do not refetch on focus", async () => {
  let calls = 0;
  const Probe = () => {
    useSWR("focus-probe", () => ++calls);
    return null;
  };
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0, focusThrottleInterval: 0 }}>
      <MedialaneAppProvider value={app}>
        <Probe />
      </MedialaneAppProvider>
    </SWRConfig>,
  );
  await waitFor(() => expect(calls).toBe(1));
  act(() => {
    window.dispatchEvent(new Event("focus"));
  });
  await new Promise((r) => setTimeout(r, 50));
  expect(calls).toBe(1);
});

test("404s are not logged; other failures are", () => {
  const spy = spyOn(console, "error").mockImplementation(() => {});
  MEDIALANE_SWR_DEFAULTS.onError({ status: 404 }, "k", {} as never);
  MEDIALANE_SWR_DEFAULTS.onError({ status: 500 }, "k", {} as never);
  expect(spy).toHaveBeenCalledTimes(1);
  spy.mockRestore();
});
