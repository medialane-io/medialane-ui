import { afterEach, expect, test, mock } from "bun:test";

mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/", useRouter: () => ({ push: () => {} }) }));
mock.module("next/image", () => ({ default: () => <div /> }));
globalThis.fetch = (async () => new Response(JSON.stringify({ data: { usd: {} } }))) as unknown as typeof fetch;

const { cleanup, fireEvent, render, waitFor } = await import("@testing-library/react");
const { MediaWalletHome } = await import("./media-wallet-home.js");
const { MediaWalletAppContext } = await import("./types.js");
const { MedialaneAppProvider } = await import("../medialane-app.js");
import { getTokenBySymbol } from "@medialane/sdk";
import type { MediaWalletAppProps } from "./types.js";
import type { MedialaneApp } from "../medialane-app.js";

afterEach(() => {
  cleanup();
  ownedTokens = [];
  heldToken = null;
});

const app = (over: Partial<MediaWalletAppProps>): MediaWalletAppProps =>
  ({
    useWalletSession: () => ({ address: "0x36a8000000000000000000000000000000000020d2", hasWallet: true, isDeployed: true, signer: null }),
    resolveImage: () => null,
    useAccountEmail: () => null,
    useEmailStatus: () => null,
    emailBanner: { href: "/verify", text: () => "" },
    ...over,
  }) as unknown as MediaWalletAppProps;

let ownedTokens: unknown[] = [];
let heldToken: string | null = null;

const medialaneApp = {
  getClient: () => ({
    api: { tokens: { ownedBy: async () => ({ data: ownedTokens }) } },
    provider: {
      callContract: async ({ contractAddress }: { contractAddress: string }) => [contractAddress === heldToken ? "0x4c4b40" : "0x0", "0x0"],
    },
  }),
  getSigner: () => { throw new Error("unused"); },
  walletAddress: null,
  onRequireWallet: () => {},
} as unknown as MedialaneApp;

const renderHome = (props: MediaWalletAppProps) =>
  render(
    <MedialaneAppProvider value={medialaneApp}>
      <MediaWalletAppContext.Provider value={props}>
        <MediaWalletHome onNavigate={() => {}} onClose={() => {}} />
      </MediaWalletAppContext.Provider>
    </MedialaneAppProvider>,
  );

test("the email banner uses the app's link and text", () => {
  const { getByText } = renderHome(
    app({
      useEmailStatus: () => ({ email: "me@example.com", emailVerified: false, deadline: "2026-10-20" }),
      emailBanner: { href: "/settings/email", text: (deadline) => `Verify by ${deadline}` },
    }),
  );
  expect(getByText("Verify by 2026-10-20").closest("a")?.getAttribute("href")).toBe("/settings/email");
});

test("no email banner once the email is verified", () => {
  const { queryByText } = renderHome(
    app({ useEmailStatus: () => ({ email: "me@example.com", emailVerified: true }), emailBanner: { href: "/verify", text: () => "Verify soon" } }),
  );
  expect(queryByText("Verify soon")).toBeNull();
});

test("the panel ends without a link to another wallet", () => {
  const { queryByText } = renderHome(app({}));
  expect(queryByText("Use another wallet")).toBeNull();
});

test("without minted NFTs the NFTs title is not shown", async () => {
  const { queryByText, getByText } = renderHome(app({}));
  expect(queryByText("NFTs")).toBeNull();
  await waitFor(() => expect(getByText("Creator Launchpad")).toBeTruthy());
  expect(queryByText("NFTs")).toBeNull();
});

test("the Creator Launchpad card comes after the NFTs", async () => {
  ownedTokens = [{ contractAddress: "0xabc", tokenId: "1", metadata: { name: "One", image: null, ipType: null } }];
  const { getByText } = renderHome(
    app({ useWalletSession: () => ({ address: "0x36a8000000000000000000000000000000000030e3", hasWallet: true, isDeployed: true, signer: null }) } as never),
  );
  await waitFor(() => expect(getByText("NFTs")).toBeTruthy());
  const nfts = getByText("NFTs");
  const launchpad = getByText("Creator Launchpad");
  expect(nfts.compareDocumentPosition(launchpad) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

test("Fund your account is a soft button, not a filled one", () => {
  const { getByText } = renderHome(app({}));
  const button = getByText("Fund your account");
  expect(button.className).toContain("bg-foreground/[0.06]");
  expect(button.getAttribute("style")).toBeNull();
});

const renderFundAccount = (props: MediaWalletAppProps) =>
  render(
    <MedialaneAppProvider value={medialaneApp}>
      <MediaWalletAppContext.Provider value={props}>
        <div id="media-wallet-canvas" />
        <MediaWalletHome onNavigate={() => {}} onClose={() => {}} autoOpenFundAccount />
      </MediaWalletAppContext.Provider>
    </MedialaneAppProvider>,
  );

const ADDRESS = "0x36a8000000000000000000000000000000000020d2";

test("Fund your account lists each funding option the app enables, each opening in a new tab", async () => {
  const { findByText, getByText } = renderFundAccount(
    app({
      starknetFunding: {
        moonPayStarknetBuyUrl: (address) => `/api/moonpay/starknet/buy?address=${address}`,
        layerswapStarknet: true,
      },
    }),
  );
  expect(await findByText("Receive from Starknet wallet")).toBeTruthy();

  const moonPay = getByText("Add money with MoonPay").closest("a");
  expect(moonPay?.getAttribute("href")).toBe(`/api/moonpay/starknet/buy?address=${ADDRESS}`);
  expect(moonPay?.getAttribute("target")).toBe("_blank");

  const layerswap = new URL(getByText("Ramp with Layerswap").closest("a")?.getAttribute("href") ?? "");
  expect(layerswap.hostname).toBe("layerswap.io");
  expect(layerswap.searchParams.get("destination_address")).toBe(ADDRESS);
});

test("without providers, Fund your account offers only Receive from Starknet wallet", async () => {
  const { findByText, queryByText } = renderFundAccount(app({}));
  expect(await findByText("Receive from Starknet wallet")).toBeTruthy();
  expect(queryByText("Add money with MoonPay")).toBeNull();
  expect(queryByText("Add money with Ramp")).toBeNull();
  expect(queryByText("Ramp with Layerswap")).toBeNull();
  expect(queryByText("Ramp funds with NEAR Intents")).toBeNull();
});

test("Ramp funds with NEAR Intents opens in the panel, and Back returns to the options", async () => {
  const { findByText, getByLabelText, getByText } = renderFundAccount(app({ starknetFunding: { nearIntentsStarknetApi: "/api/near-intents/starknet" } }));
  fireEvent.click(await findByText("Ramp funds with NEAR Intents"));
  expect(getByLabelText("Refund address")).toBeTruthy();
  fireEvent.click(getByLabelText("Back"));
  expect(getByText("Receive from Starknet wallet")).toBeTruthy();
});

test("Receive from Starknet wallet shows the address, and Back returns to the options", async () => {
  const { findByText, getByText, getByLabelText, queryByText } = renderFundAccount(app({}));
  fireEvent.click(await findByText("Receive from Starknet wallet"));
  expect(getByText(ADDRESS)).toBeTruthy();
  expect(getByText("Use Starknet only.")).toBeTruthy();
  fireEvent.click(getByLabelText("Back"));
  expect(queryByText(ADDRESS)).toBeNull();
  expect(getByText("Receive from Starknet wallet")).toBeTruthy();
});

test("the exchange and transfer guides open in the panel, and Back returns to the options", async () => {
  const { findByText, getByText, getByLabelText } = renderFundAccount(app({}));
  fireEvent.click(await findByText("Send or receive from your exchange (Binance, Kraken)"));
  expect(getByText("Receive from Binance")).toBeTruthy();
  fireEvent.click(getByLabelText("Back"));
  fireEvent.click(getByText("How to transfer crypto to your wallet account"));
  expect(getByText("Receive from another wallet")).toBeTruthy();
  fireEvent.click(getByLabelText("Back"));
  expect(getByText("Receive from Starknet wallet")).toBeTruthy();
});

test("an account that holds only USDC can send it", async () => {
  heldToken = getTokenBySymbol("USDC")!.address;
  const { findByText } = renderHome(
    app({ useWalletSession: () => ({ address: "0x36a8000000000000000000000000000000000040f4", hasWallet: true, isDeployed: true, signer: null }) } as never),
  );
  expect((await findByText("Send")).closest("button")?.disabled).toBe(false);
});
