import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Award } from "lucide-react";
import { SWRConfig } from "swr";
import type { ApiSession } from "@medialane/sdk";
import { SignedIn, testOwner, testSession, testWallet } from "../../test-wallet.js";

let search = "";
let replaced: string[] = [];
const router = { push: () => {}, replace: (to: string) => replaced.push(to) };
mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(search), usePathname: () => "/", useRouter: () => router }));

const { ConnectAccount } = await import("./connect-account.js");
const { FinishAccount } = await import("./finish-account.js");

const realFetch = globalThis.fetch;
/** No confetti: the test page has no canvas to draw on. */
const realMatchMedia = window.matchMedia;
beforeEach(() => {
  window.matchMedia = (() => ({ matches: true })) as never;
  search = "";
  replaced = [];
});
afterEach(() => {
  cleanup();
  window.matchMedia = realMatchMedia;
  globalThis.fetch = realFetch;
});

const here = () => testWallet();
const notHere = () => testWallet({ stored: null });

function connect(session: ApiSession | null, { wallet } = notHere()) {
  globalThis.fetch = (async () => Response.json(testSession())) as never;
  render(
    <SignedIn session={session} deployed>
      <ConnectAccount wallet={wallet} home="/home" valueProps={[{ label: "Own NFTs", icon: Award }]} />
    </SignedIn>,
  );
}
function finish(session: ApiSession | null, { wallet } = notHere()) {
  render(
    <SignedIn session={session} deployed>
      <FinishAccount wallet={wallet} home="/home" />
    </SignedIn>,
  );
}

test("connect shows what the app offers, once to screen readers", () => {
  connect(null);
  screen.getByText("Connect with email");
  expect(screen.getAllByText("Own NFTs").map((el) => !!el.closest("[aria-hidden]"))).toEqual([false, true]);
});

test("connect goes on to the page asked for, or home", async () => {
  search = "redirect_url=%2Fportfolio";
  connect(testSession(), here());
  await waitFor(() => expect(replaced).toEqual(["/portfolio"]));
  cleanup();
  replaced = [];
  search = "redirect_url=https%3A%2F%2Fevil.example";
  connect(testSession(), here());
  await waitFor(() => expect(replaced).toEqual(["/home"]));
});

test("connect welcomes back someone whose wallet is not on this browser", async () => {
  connect(null, testWallet({ stored: null, accountApi: { requestEmailCode: async () => {}, verifyEmailCode: async () => {}, walletRecovery: async () => ({ enabled: false, state: "none" }) } }));
  fireEvent.change(screen.getByPlaceholderText("name@example.com"), { target: { value: "me@example.com" } });
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByText(/Enter the 6-digit code/);
  fireEvent.change(document.querySelector("input[data-input-otp]")!, { target: { value: "123456" } });
  await screen.findByText("Welcome back");
  expect(screen.queryAllByText("Own NFTs")).toHaveLength(0);
});

test("finishing an account sends anyone signed out, or without the key here, to connect and back", () => {
  search = "redirect_url=%2Fportfolio";
  finish(null);
  expect(replaced).toEqual(["/connect?redirect_url=%2Fportfolio"]);
  cleanup();
  replaced = [];
  search = "";
  finish(testSession());
  expect(replaced).toEqual(["/connect?redirect_url=%2Fhome"]);
});

test("finishing an account sends nobody anywhere before the session is known", () => {
  globalThis.fetch = (() => new Promise(() => {})) as never;
  const { wallet } = notHere();
  render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <FinishAccount wallet={wallet} home="/home" />
    </SWRConfig>,
  );
  expect(replaced).toEqual([]);
});

test("finishing an account sets the wallet up, celebrates, then goes on", async () => {
  let made = 0;
  globalThis.fetch = (async () => Response.json(testSession())) as never;
  const app = testWallet({ stored: null, media: { completeDeployment: async () => { made++; app.save(testOwner()); } } });
  finish(testSession({ walletAddress: null }), app);
  screen.getByText("Secure the account");
  await screen.findByText("All set.");
  expect(made).toBe(1);
  expect(replaced).toEqual([]);
  await waitFor(() => expect(replaced).toEqual(["/home"]), { timeout: 3000 });
});
