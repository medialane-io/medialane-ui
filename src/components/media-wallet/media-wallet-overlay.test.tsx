import { afterEach, expect, test, mock } from "bun:test";

mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/", useRouter: () => ({ push: () => {} }) }));
mock.module("next/image", () => ({ default: () => <div /> }));
globalThis.fetch = (async () => new Response(JSON.stringify({ data: { usd: {} } }))) as unknown as typeof fetch;

const { act, cleanup, fireEvent, render, waitFor } = await import("@testing-library/react");
const { MediaWalletOverlay, useMediaWallet } = await import("./media-wallet-overlay.js");
const { WalletNavigationContext } = await import("./navigation.js");
const { MediaWalletAppContext } = await import("./types.js");
const { MedialaneAppProvider } = await import("../medialane-app.js");
import type { MediaWalletAppProps } from "./types.js";
import { SignedIn, testWallet } from "../../test-wallet.js";
import type { MedialaneApp } from "../medialane-app.js";

afterEach(() => cleanup());

const props = {
  resolveImage: () => null,
  emailBanner: { href: "/verify", text: () => "" },
  explorerUrl: "https://voyager.online",
  wallet: testWallet().wallet,
} satisfies MediaWalletAppProps;

const medialaneApp = {
  getClient: () => ({
    api: {
      tokens: { ownedBy: async () => ({ data: [] }) },
      activity: { wallet: async () => ({ data: [] }), byAddress: async () => ({ data: [] }) },
    },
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
  expect(!!view.queryByRole("dialog")).toBe(false);
  act(() => useMediaWallet().open());
  expect(await view.findByRole("dialog", { name: "Media Wallet" })).toBeTruthy();
  expect(view.getByLabelText("Close wallet")).toBeTruthy();
});

test("opening another screen while the wallet is open shows it, and Back shows Home", async () => {
  const view = renderOverlay();
  act(() => useMediaWallet().open());
  await view.findByLabelText("Close wallet");
  act(() => useMediaWallet().open({ name: "activity" }));
  expect(view.getByRole("heading", { name: "Activity" })).toBeTruthy();
  fireEvent.click(view.getByLabelText("Back"));
  expect(view.getByLabelText("Profile and settings")).toBeTruthy();
});

test("while busy the wallet has no way out", async () => {
  const navigation = { view: { name: "activity" }, viewKey: 1, busy: true, push() {}, back() {}, reset() {}, close() {}, setBusy() {} } as const;
  const { default: MediaWalletPanel } = await import("./media-wallet-panel.js");
  const view = render(
    <SignedIn deployed>
      <MedialaneAppProvider value={medialaneApp}>
        <MediaWalletAppContext.Provider value={props}>
          <WalletNavigationContext.Provider value={navigation}>
            <MediaWalletPanel open />
          </WalletNavigationContext.Provider>
        </MediaWalletAppContext.Provider>
      </MedialaneAppProvider>
    </SignedIn>,
  );
  expect(view.getByRole("dialog", { name: "Media Wallet" })).toBeTruthy();
  expect(view.queryByLabelText("Close wallet")).toBeNull();
  expect(view.queryByLabelText("Settings")).toBeNull();
});

// Waits compare booleans: a failed check on an element prints the whole test DOM, which takes seconds.
test("Escape closes the overlay after it has loaded", async () => {
  const view = renderOverlay();
  act(() => useMediaWallet().open());
  await view.findByLabelText("Close wallet");
  act(() => { fireEvent.keyDown(document, { key: "Escape" }); });
  await waitFor(() => expect(!!view.queryByLabelText("Close wallet")).toBe(false));
});

test("the overlay module does not import the wallet UI or animation library statically", async () => {
  const src = await Bun.file(new URL("./media-wallet-overlay.tsx", import.meta.url)).text();
  expect(src).not.toMatch(/from "\.\/media-wallet\.js"/);
  expect(src).not.toMatch(/from "framer-motion"/);
});
