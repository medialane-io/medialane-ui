import { afterEach, expect, test, mock } from "bun:test";

mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/", useRouter: () => ({ push: () => {} }) }));
mock.module("next/image", () => ({ default: () => <div /> }));
globalThis.fetch = (async () => new Response(JSON.stringify({ data: { usd: {} } }))) as unknown as typeof fetch;

const { act, cleanup, fireEvent, render, waitFor } = await import("@testing-library/react");
const { MediaWalletOverlay, useMediaWallet } = await import("./media-wallet-overlay.js");
const { MedialaneAppProvider } = await import("../medialane-app.js");
import type { MediaWalletAppProps } from "./types.js";
import type { MedialaneApp } from "../medialane-app.js";

afterEach(() => cleanup());

const props = {
  useWalletSession: () => ({ address: "0x36a8000000000000000000000000000000000020d2", hasWallet: true, isDeployed: true, signer: null }),
  useWriteAction: () => ({ status: "idle", run: async () => {}, reset: () => {} }),
  resolveImage: () => null,
  useAccountEmail: () => null,
  useEmailStatus: () => null,
  emailBanner: { href: "/verify", text: () => "" },
  explorerUrl: "https://voyager.online",
  wallet: { completeDeployment: async () => {} },
} as unknown as MediaWalletAppProps;

const medialaneApp = {
  getClient: () => ({
    api: { tokens: { ownedBy: async () => ({ data: [] }) } },
    provider: { callContract: async () => ["0x0", "0x0"] },
  }),
  getSigner: () => { throw new Error("unused"); },
  walletAddress: null,
  onRequireWallet: () => {},
} as unknown as MedialaneApp;

const renderOverlay = () =>
  render(
    <MedialaneAppProvider value={medialaneApp}>
      <MediaWalletOverlay {...props} />
    </MedialaneAppProvider>,
  );

test("the wallet overlay renders nothing until first opened, then shows the wallet", async () => {
  const view = renderOverlay();
  expect(document.querySelector(".nav-canvas-overlay")).toBeNull();
  act(() => useMediaWallet().open());
  expect(await view.findByLabelText("Close wallet")).toBeTruthy();
});

test("Escape closes the overlay after it has loaded", async () => {
  const t0 = performance.now();
  const step = (name: string) => console.log(`[diag] ${name} +${Math.round(performance.now() - t0)}ms`);
  await import("../motion-features.js");
  step("motion features imported");
  const view = renderOverlay();
  step("rendered");
  act(() => useMediaWallet().open());
  step("opened");
  await view.findByLabelText("Close wallet");
  step("found close");
  act(() => { fireEvent.keyDown(document, { key: "Escape" }); });
  step("escape dispatched");
  await waitFor(() => expect(view.queryByLabelText("Close wallet")).toBeNull(), { timeout: 10000 });
  step("closed");
}, 20000);

test("the overlay module does not import the wallet UI or animation library statically", async () => {
  const src = await Bun.file(new URL("./media-wallet-overlay.tsx", import.meta.url)).text();
  expect(src).not.toMatch(/from "\.\/media-wallet\.js"/);
  expect(src).not.toMatch(/from "framer-motion"/);
});
