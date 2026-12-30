import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import { MedialaneApiError } from "@medialane/sdk";
import type { MedialaneClient } from "@medialane/sdk/starknet";
import { MedialaneAppProvider, type MedialaneApp } from "./medialane-app.js";

mock.module("next/image", () => ({ default: ({ alt }: { alt?: string }) => <span data-alt={alt} /> }));
mock.module("next/navigation", () => ({ useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }), usePathname: () => "/", useSearchParams: () => new URLSearchParams() }));

const { SubscriptionCreate } = await import("./launchpad/subscription-create.js");
const { SubscriptionPage } = await import("./subscription-page.js");
const { SubscriptionsPage } = await import("./subscriptions-page.js");

const ME = `0x${"aa".padStart(64, "0")}`;
const OTHER = `0x${"bb".padStart(64, "0")}`;
const PRIVATE = `0x${"c1".padStart(64, "0")}`;

const subscription = (creator: string, over = {}) => ({
  id: "s1", creator, title: "Weekly lessons with Ana", description: "Four a month", image: null, contentTitle: null,
  price: "10500000", periodDays: 30, active: true, createdAt: "2026-12-30T00:00:00.000Z", ...over,
});

let copied: string[] = [];
beforeEach(() => {
  copied = [];
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (text: string) => { copied.push(text); } } });
  window.location.hash = "";
});
afterEach(() => cleanup());

function setup(ui: React.ReactNode, data: { found?: object | null; mine?: object[]; api?: object; app?: Partial<MedialaneApp> } = {}) {
  const calls: [string, ...unknown[]][] = [];
  const track = (name: string, result: unknown) => async (...args: unknown[]) => { calls.push([name, ...args]); return result; };
  const client = {
    api: {
      subscriptions: {
        find: async () => data.found ?? null,
        mine: async () => data.mine ?? [],
        create: track("create", { ...subscription(ME), title: "Lessons", contentUrl: "https://a.test", receivingAddress: PRIVATE }),
        update: track("update", {}),
        payment: track("payment", { receivingAddress: PRIVATE, token: "0x1", price: "10500000" }),
        createPass: track("createPass", { pass: "1800000000.abc-_", endsAt: "2027-01-29T00:00:00.000Z" }),
        open: track("open", { title: null, url: "https://a.test/lessons", endsAt: "2027-01-29T00:00:00.000Z" }),
        ...data.api,
      },
    },
  } as unknown as MedialaneClient;
  const signed: { message: Record<string, unknown> }[] = [];
  const app = {
    getClient: () => client,
    getSigner: () => ({ address: ME, execute: async () => ({ txHash: "0x1" }), signTypedData: async (typed: never) => { signed.push(typed); return ["0x1", "0x2"]; } }),
    walletAddress: ME, signedIn: true, onRequireWallet: () => { calls.push(["connect"]); }, ...data.app,
  } as MedialaneApp;
  const view = render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MedialaneAppProvider value={app}>{ui}</MedialaneAppProvider>
    </SWRConfig>,
  );
  return { view, calls, signed };
}

const fill = (view: ReturnType<typeof setup>["view"], address: string, price = "10.5") => {
  for (const [label, value] of [["Name", "Lessons"], ["Price in USDC", price], ["Link to the content", "https://a.test"], ["Address that receives the payments", address]] as const) {
    fireEvent.change(view.getByLabelText(label), { target: { value } });
  }
};

test("a subscription is created with the price in USDC units and the chosen length", async () => {
  const { view, calls } = setup(<SubscriptionCreate />);
  fill(view, PRIVATE);
  fireEvent.click(view.getByText("Year"));
  fireEvent.click(view.getByText("Create subscription"));
  await waitFor(() => expect(view.getByText("Lessons is ready")).toBeTruthy());
  expect(calls).toEqual([["create", { title: "Lessons", description: null, image: null, contentUrl: "https://a.test", price: "10500000", periodDays: 365, receivingAddress: PRIVATE }]]);
  expect(view.getByText("Open its page").getAttribute("href")).toBe("/launchpad/subscriptions/s1");
});

test("the connected wallet, however it is written, is refused until the creator confirms", async () => {
  const { view, calls } = setup(<SubscriptionCreate />);
  fill(view, ME.toUpperCase().replace("0X", "0x"));
  const button = view.getByText("Create subscription") as HTMLButtonElement;
  await waitFor(() => expect(button.disabled).toBe(true));
  fireEvent.click(view.getByRole("checkbox"));
  await waitFor(() => expect(button.disabled).toBe(false));
  fireEvent.click(button);
  await waitFor(() => expect(calls.length).toBe(1));
});

test("a zero price or a short address is not sent", async () => {
  const { view, calls } = setup(<SubscriptionCreate />);
  fill(view, "0x12", "0");
  fireEvent.click(view.getByText("Create subscription"));
  await waitFor(() => expect(view.getByText("Paste a Starknet address")).toBeTruthy());
  expect(view.getByText("Enter a price in USDC")).toBeTruthy();
  expect(calls).toEqual([]);
});

test("a visitor sees the payment address only after asking to subscribe", async () => {
  const { view } = setup(<SubscriptionPage id="s1" />, { found: subscription(OTHER) });
  await waitFor(() => expect(view.getByText("Subscribe")).toBeTruthy());
  expect(view.getByText("10.5 USDC for 30 days")).toBeTruthy();
  expect(view.container.textContent).not.toContain(PRIVATE);
  fireEvent.click(view.getByText("Subscribe"));
  await waitFor(() => expect(view.getByText("1. Send 10.5 USDC privately")).toBeTruthy());
  fireEvent.click(view.getByText("Copy address"));
  fireEvent.click(view.getByText("Copy my address"));
  expect(copied).toEqual([PRIVATE, ME]);
});

test("a visitor without a wallet is asked to connect", async () => {
  const { view, calls } = setup(<SubscriptionPage id="s1" />, { found: subscription(OTHER), app: { walletAddress: null } });
  await waitFor(() => expect(view.getByText("Subscribe")).toBeTruthy());
  fireEvent.click(view.getByText("Subscribe"));
  expect(calls).toEqual([["connect"]]);
});

test("a pass link opens the content after the subscriber signs", async () => {
  window.location.hash = "#pass=1800000000.abc-_";
  const { view, calls, signed } = setup(<SubscriptionPage id="s1" />, { found: subscription(OTHER) });
  await waitFor(() => expect(view.getByText("Open the content")).toBeTruthy());
  fireEvent.click(view.getByText("Open the content"));
  await waitFor(() => expect(view.getByText("View the content").closest("a")?.getAttribute("href")).toBe("https://a.test/lessons"));
  const { expiresAt } = calls[0]![2] as { expiresAt: number };
  expect(calls).toEqual([["open", "s1", { subscriber: ME, expiresAt, signature: ["0x1", "0x2"], pass: "1800000000.abc-_" }]]);
  expect(signed[0]!.message).toEqual({ subscription: "s1", expiresAt });
  expect(expiresAt - Date.now() / 1000).toBeGreaterThan(100);
  expect(expiresAt - Date.now() / 1000).toBeLessThan(300);
});

test("a refused pass shows the reason, and a busy chain says to try again", async () => {
  window.location.hash = "#pass=1.x";
  for (const [status, reason, shown] of [
    [403, "This subscription has ended. Renew it to continue.", "This subscription has ended. Renew it to continue."],
    [503, "x", "We couldn't check this right now. Please try again in a moment."],
  ] as const) {
    const open = async () => { throw new MedialaneApiError(status, reason, undefined, { error: reason }); };
    const { view } = setup(<SubscriptionPage id="s1" />, { found: subscription(OTHER), api: { open } });
    await waitFor(() => expect(view.getByText("Open the content")).toBeTruthy());
    fireEvent.click(view.getByText("Open the content"));
    await waitFor(() => expect(view.getByRole("alert").textContent).toBe(shown));
    cleanup();
  }
});

test("the creator makes a subscriber's link, with the pass after the #", async () => {
  const { view, calls } = setup(<SubscriptionPage id="s1" />, { found: subscription(ME) });
  await waitFor(() => expect(view.getByText("Give a subscriber access")).toBeTruthy());
  expect(view.queryByText("Subscribe")).toBeNull();
  const create = view.getByText("Create their link") as HTMLButtonElement;
  expect(create.disabled).toBe(true);
  fireEvent.change(view.getByLabelText("Subscriber's address"), { target: { value: ` ${OTHER} ` } });
  fireEvent.click(create);
  await waitFor(() => expect(view.getByText("Copy their link")).toBeTruthy());
  expect(calls).toEqual([["createPass", "s1", { subscriber: OTHER }]]);
  fireEvent.click(view.getByText("Copy their link"));
  const link = new URL(copied[0]!);
  expect(link.search).toBe("");
  expect(new URLSearchParams(link.hash.slice(1)).get("pass")).toBe("1800000000.abc-_");
  // Another address never shows the first one's link.
  fireEvent.change(view.getByLabelText("Subscriber's address"), { target: { value: PRIVATE } });
  expect(view.queryByText("Copy their link")).toBeNull();
});

test("the creator closes the subscription, and a closed one takes no payments", async () => {
  const own = setup(<SubscriptionPage id="s1" />, { found: subscription(ME) });
  await waitFor(() => expect(own.view.getByText("Close")).toBeTruthy());
  fireEvent.click(own.view.getByText("Close"));
  await waitFor(() => expect(own.calls).toEqual([["update", "s1", { active: false }]]));
  cleanup();
  const { view } = setup(<SubscriptionPage id="s1" />, { found: subscription(OTHER, { active: false }) });
  await waitFor(() => expect(view.getByText("This subscription is closed to new payments.")).toBeTruthy());
  expect(view.queryByText("Subscribe")).toBeNull();
});

test("my subscriptions are listed once signed in", async () => {
  const { view } = setup(<SubscriptionsPage />, { mine: [subscription(ME, { active: false })] });
  await waitFor(() => expect(view.getByText("Weekly lessons with Ana").closest("a")?.getAttribute("href")).toBe("/launchpad/subscriptions/s1"));
  expect(view.getByText(/Closed/)).toBeTruthy();
  cleanup();
  expect(setup(<SubscriptionsPage />, { app: { signedIn: false } }).view.getByText("Sign in to see yours")).toBeTruthy();
});
