import { afterAll, afterEach, expect, test, mock } from "bun:test";

mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/", useRouter: () => ({ push: () => {} }) }));
mock.module("next/image", () => ({ default: () => <div /> }));
globalThis.fetch = (async () => new Response(JSON.stringify({ data: { usd: {} } }))) as unknown as typeof fetch;

// The exit animation takes seconds in the test DOM on Linux; browsers finish it in 0.18s.
const { MotionGlobalConfig } = await import("framer-motion");
MotionGlobalConfig.skipAnimations = true;

const { act, cleanup, fireEvent, render, waitFor } = await import("@testing-library/react");
const { MediaWalletOverlay, useMediaWallet } = await import("./media-wallet-overlay.js");
const { MedialaneAppProvider } = await import("../medialane-app.js");
import type { MediaWalletAppProps } from "./types.js";
import { SignedIn, testWallet } from "../../test-wallet.js";
import type { MedialaneApp } from "../medialane-app.js";

afterEach(() => cleanup());
afterAll(() => { MotionGlobalConfig.skipAnimations = false; });

const props = {
  resolveImage: () => null,
  emailBanner: { href: "/verify", text: () => "" },
  explorerUrl: "https://voyager.online",
  wallet: testWallet().wallet,
} satisfies MediaWalletAppProps;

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
    <SignedIn deployed>
      <MedialaneAppProvider value={medialaneApp}>
        <MediaWalletOverlay {...props} />
      </MedialaneAppProvider>
    </SignedIn>,
  );

test("the wallet overlay renders nothing until first opened, then shows the wallet", async () => {
  const view = renderOverlay();
  expect(document.querySelector(".nav-canvas-overlay")).toBeNull();
  act(() => useMediaWallet().open());
  expect(await view.findByLabelText("Close wallet")).toBeTruthy();
});

test("Escape closes the overlay after it has loaded", async () => {
  const view = renderOverlay();
  act(() => useMediaWallet().open());
  await view.findByLabelText("Close wallet");
  act(() => { fireEvent.keyDown(document, { key: "Escape" }); });
  await waitFor(() => expect(view.queryByLabelText("Close wallet")).toBeNull());
});

test("the overlay module does not import the wallet UI or animation library statically", async () => {
  const src = await Bun.file(new URL("./media-wallet-overlay.tsx", import.meta.url)).text();
  expect(src).not.toMatch(/from "\.\/media-wallet\.js"/);
  expect(src).not.toMatch(/from "framer-motion"/);
});
