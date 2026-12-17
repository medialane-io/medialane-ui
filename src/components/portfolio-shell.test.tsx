import { expect, test, mock, afterEach } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import type { MedialaneClient } from "@medialane/sdk/starknet";
import type { MedialaneApp } from "./medialane-app.js";

let PATH = "/portfolio/received";
mock.module("next/navigation", () => ({ useRouter: () => ({ push: () => {}, replace: () => {} }), usePathname: () => PATH, useSearchParams: () => new URLSearchParams() }));

const { PortfolioShell, PORTFOLIO_TABS } = await import("./portfolio-shell.js");
const { MedialaneAppProvider } = await import("./medialane-app.js");

afterEach(() => { cleanup(); localStorage.clear(); PATH = "/portfolio/received"; });

const ME = "0x00000000000000000000000000000000000000000000000000000000000000aa";
const OTHER = "0x00000000000000000000000000000000000000000000000000000000000000bb";
const offer = (h: string) => ({ orderHash: h, offerer: OTHER, status: "ACTIVE", offer: { itemType: "ERC20" }, consideration: { itemType: "ERC721" } });

interface Owned { collections?: unknown[]; activities?: unknown[]; totalXp?: number }

function renderShell(app: Partial<MedialaneApp>, props: Partial<Parameters<typeof PortfolioShell>[0]> = {}, owned: Owned = {}) {
  const rewards = owned.totalXp === undefined ? null : { currentLevelName: "Starter", totalXp: owned.totalXp };
  const client = { api: { orders: { byUser: async () => ({ data: [] }), receivedBy: async () => ({ data: [offer("r1"), offer("r2")] }) }, rewards: { get: async () => rewards }, collections: { list: async () => ({ data: owned.collections ?? [] }) }, activity: { byAddress: async () => ({ data: owned.activities ?? [] }) }, sponsorship: { offers: async () => ({ data: [] }), proposals: async () => ({ data: [] }), licenses: async () => ({ data: [] }) } } } as unknown as MedialaneClient;
  const value = { getClient: () => client, getSigner: () => { throw new Error("unused"); }, walletAddress: ME, onRequireWallet: () => {}, ...app } as MedialaneApp;
  return render(<SWRConfig value={{ provider: () => new Map() }}><MedialaneAppProvider value={value}><PortfolioShell {...props}><p>tab body</p></PortfolioShell></MedialaneAppProvider></SWRConfig>);
}

test("signed out shows the app's sign-in", () => {
  let asked = 0;
  const view = renderShell({ walletAddress: null, connectLabel: "Connect with email", onRequireWallet: () => { asked++; } });
  expect(view.queryByText("tab body")).toBeNull();
  fireEvent.click(view.getByText("Connect with email"));
  expect(asked).toBe(1);
});

test("while the wallet is loading nothing asks to sign in", () => {
  const view = renderShell({ walletAddress: null, walletLoading: true });
  expect(view.queryByRole("button")).toBeNull();
  expect(view.queryByText("tab body")).toBeNull();
});

test("signed in shows the tabs with the received count and the tab body", async () => {
  const view = renderShell({});
  expect(view.getByText("tab body")).toBeTruthy();
  await waitFor(() => expect(view.getByText("Offers received (2)")).toBeTruthy());
  expect(view.getByText("Assets")).toBeTruthy();
});

test("tabs with nothing in them are hidden until they have something", async () => {
  const view = renderShell({});
  await waitFor(() => expect(view.getByText("Offers received (2)")).toBeTruthy());
  expect(view.queryByText("Listings")).toBeNull();
  expect(view.queryByText("Offers sent")).toBeNull();
  expect(view.queryByText("Counter-offers")).toBeNull();
  expect(view.queryByText("Sponsorships")).toBeNull();
  expect(view.getByText("Assets")).toBeTruthy();
});

test("a new account with no collections and no activity sees only Assets", async () => {
  const view = renderShell({}, {}, { collections: [], activities: [] });
  await waitFor(() => expect(view.getByText("Offers received (2)")).toBeTruthy());
  await new Promise((r) => setTimeout(r, 20));
  expect(view.getByText("Assets")).toBeTruthy();
  expect(view.queryByText("Collections")).toBeNull();
  expect(view.queryByText("Activity")).toBeNull();
});

test("an account with a collection and activity sees both tabs", async () => {
  const view = renderShell({}, {}, { collections: [{ contractAddress: "0xc1" }], activities: [{ type: "mint" }] });
  await waitFor(() => expect(view.getByText("Collections")).toBeTruthy());
  await waitFor(() => expect(view.getByText("Activity")).toBeTruthy());
});

test("the open tab stays visible even when it is empty", async () => {
  PATH = "/portfolio/collections";
  const view = renderShell({}, {}, { collections: [] });
  await new Promise((r) => setTimeout(r, 20));
  expect(view.getByText("Collections")).toBeTruthy();
});

test("the XP chip shows only once there is XP", async () => {
  const none = renderShell({}, {}, { totalXp: 0 });
  await waitFor(() => expect(none.getByText("Offers received (2)")).toBeTruthy());
  await new Promise((r) => setTimeout(r, 20));
  expect(none.queryByText(/XP/)).toBeNull();
  cleanup();
  const some = renderShell({}, {}, { totalXp: 20 });
  await waitFor(() => expect(some.getByText("20 XP")).toBeTruthy());
});

test("the header is titled Portfolio and does not lead with the full address", async () => {
  const view = renderShell({});
  expect(view.getByRole("heading", { name: "Portfolio" })).toBeTruthy();
  expect(view.container.textContent).not.toContain(ME);
  expect(view.container.textContent).not.toContain("0x000000…0000aa");
  expect(view.container.textContent).toContain("0x0000…00aa");
});

test("licensing shows when the app reports licensing offers", async () => {
  const view = renderShell({}, { licensing: { present: true, isLoading: false } });
  await waitFor(() => expect(view.getByText("Licensing")).toBeTruthy());
});

test("licensing is hidden when the app reports none", async () => {
  const view = renderShell({}, { licensing: { present: false, isLoading: false } });
  await waitFor(() => expect(view.getByText("Offers received (2)")).toBeTruthy());
  expect(view.queryByText("Licensing")).toBeNull();
});

test("an app can pass its own tabs", () => {
  const tabs = PORTFOLIO_TABS.flatMap((t) => (t.key === "collections" ? [t, { key: "coins", label: "Coins", href: "/portfolio/coins" }] : [t]));
  const view = renderShell({}, { tabs });
  expect(view.getByText("Coins")).toBeTruthy();
});
