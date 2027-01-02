import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MedialaneApiError, type ApiSession } from "@medialane/sdk";
import { SignedIn, TEST_WALLET, testOwner, testSession, testWallet } from "../../test-wallet.js";
import { SignInFlow, type SignInFlowProps } from "./sign-in-flow.js";

const EMAIL = "someone@example.com";
const account = (needsKeySetup = false) => async () => ({ walletAddress: TEST_WALLET, needsKeySetup });
const noWallet = async () => null;

let session: ApiSession | null;
let requests: string[];
let done: { celebrated: boolean }[];
let steps: string[];
const realFetch = globalThis.fetch;
/** No confetti: the test page has no canvas to draw on. */
const realMatchMedia = window.matchMedia;
const realError = console.error;

beforeEach(() => {
  window.matchMedia = (() => ({ matches: true })) as never;
  session = null;
  requests = [];
  done = [];
  steps = [];
  console.error = (...args) => (args[0] === "wallet setup failed" ? undefined : realError(...args));
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    requests.push(`${init?.method ?? "GET"} ${url}`);
    if (init?.method === "DELETE") session = null;
    return Response.json(session);
  }) as never;
});
afterEach(() => {
  cleanup();
  window.matchMedia = realMatchMedia;
  globalThis.fetch = realFetch;
  console.error = realError;
});

type Over = NonNullable<Parameters<typeof testWallet>[0]>;

/** `exists` is whether the address already has an account. Signing in starts the session. */
function show({ exists = false, accountApi = {}, media = {}, ...over }: { exists?: boolean; accountApi?: object; media?: object } & Omit<Over, "accountApi" | "media"> = {}, props: Partial<SignInFlowProps> = {}) {
  const calls = {
    emailExists: mock(async (_email: string) => exists),
    registerEmailAccount: mock(async (_email: string) => void (session = testSession({ walletAddress: null }))),
    requestEmailCode: mock(async (_email: string) => ({})),
    verifyEmailCode: mock(async (_email: string, _code: string) => void (session = testSession())),
    setupWalletKey: mock(async (_body: object) => ({ removeOwnerGuid: null as string | null })),
    walletRecovery: async () => ({ enabled: false, state: "none", readyAt: null, securityPeriod: null, newOwnerGuid: null, guardianPubkey: null }),
    ...accountApi,
  };
  const completeDeployment = mock(async (_onStep: (step: string) => void, _options: object) => {});
  const removeDevice = mock(async () => {});
  const app = testWallet({ stored: null, account: noWallet, ...over, accountApi: calls, media: { completeDeployment, removeDevice, ...media } });
  render(
    <SignedIn session={session} deployed={over.deployed ? undefined : true}>
      <SignInFlow wallet={app.wallet} onDone={(result) => done.push(result)} onStepChange={(step) => steps.push(step)} {...props} />
    </SignedIn>,
  );
  return { ...app, ...calls, completeDeployment, removeDevice };
}

const emailInput = () => screen.queryByPlaceholderText("name@example.com") as HTMLInputElement | null;
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
const press = async (name: string) => fireEvent.click(await screen.findByRole("button", { name }));
const finished = (celebrated: boolean) => waitFor(() => expect(done).toEqual([{ celebrated }]));

async function enterEmail(email = EMAIL) {
  fireEvent.change(emailInput()!, { target: { value: email } });
  await press("Continue");
}
async function enterCode(code = "123456") {
  await screen.findByText(/Enter the 6-digit code/);
  fireEvent.change(document.querySelector("input[data-input-otp]")!, { target: { value: code } });
}
async function signIn() {
  await enterEmail();
  await enterCode();
}

describe("a new email", () => {
  test("gets an account and a wallet right away when the app registers new accounts", async () => {
    const app = show({}, { newAccounts: "register" });
    await enterEmail();
    await finished(true);
    expect(app.registerEmailAccount.mock.calls).toEqual([[EMAIL]]);
    expect(app.requestEmailCode).not.toHaveBeenCalled();
    expect(app.completeDeployment).toHaveBeenCalledTimes(1);
  });

  test("is confirmed with a code before any wallet is made when the app asks for that", async () => {
    const app = show();
    await enterEmail();
    await screen.findByText(EMAIL);
    expect(app.registerEmailAccount).not.toHaveBeenCalled();
    expect(app.completeDeployment).not.toHaveBeenCalled();
    await enterCode();
    await finished(true);
    expect(app.verifyEmailCode.mock.calls).toEqual([[EMAIL, "123456"]]);
    expect(app.completeDeployment).toHaveBeenCalledTimes(1);
  });

  test("that was taken while registering is sent a code", async () => {
    const app = show({ accountApi: { registerEmailAccount: async () => { throw new MedialaneApiError(409, "ACCOUNT_EXISTS"); } } }, { newAccounts: "register" });
    await enterEmail();
    await screen.findByText(/Enter the 6-digit code/);
    expect(app.requestEmailCode.mock.calls).toEqual([[EMAIL]]);
    expect(app.completeDeployment).not.toHaveBeenCalled();
  });

  test("that is incomplete is refused before anything is sent", async () => {
    const app = show();
    await enterEmail("name@");
    await screen.findByText("Enter a full email address.");
    expect(app.requestEmailCode).not.toHaveBeenCalled();
  });

  test("says why when the code cannot be sent, and can be tried again", async () => {
    let fail = true;
    show({ accountApi: { requestEmailCode: async () => { if (fail) throw new Error("Failed to fetch"); } } });
    await enterEmail();
    await screen.findByText("The connection to Medialane dropped before an answer arrived. Check the internet connection, then repeat this.");
    fail = false;
    await press("Continue");
    await screen.findByText(/Enter the 6-digit code/);
  });
});

describe("an email with an account", () => {
  test("is sent a code, never registered again", async () => {
    const app = show({ exists: true }, { newAccounts: "register" });
    await enterEmail();
    await screen.findByText(/Enter the 6-digit code/);
    expect(app.registerEmailAccount).not.toHaveBeenCalled();
  });

  test("finishes on the browser holding its key, with nothing made and no celebration", async () => {
    const app = show({ exists: true, stored: testOwner(), account: account() });
    await signIn();
    await finished(false);
    expect(app.completeDeployment).not.toHaveBeenCalled();
  });

  test("still finishes when the network cannot say whether the key is on the wallet", async () => {
    show({ exists: true, stored: testOwner(), account: account(), owner: async () => { throw new TypeError("Failed to fetch"); } });
    await signIn();
    await finished(false);
  });

  test("gets the wallet it never had", async () => {
    const app = show({ exists: true });
    await signIn();
    await finished(true);
    expect(app.completeDeployment.mock.calls[0]![1]).toEqual({ replace: false });
  });

  test("continues a replacement that stopped halfway", async () => {
    const app = show({ exists: true, account: account(), pending: testOwner() });
    await signIn();
    await finished(true);
    expect(app.completeDeployment.mock.calls[0]![1]).toEqual({ replace: false });
  });

  test("shows a wrong code and takes another", async () => {
    let first = true;
    const verifyEmailCode = async () => {
      if (first) {
        first = false;
        throw new MedialaneApiError(400, "Incorrect code", undefined, { error: "Incorrect code" });
      }
      session = testSession();
    };
    show({ exists: true, stored: testOwner(), account: account(), accountApi: { verifyEmailCode } });
    await signIn();
    await screen.findByText("Incorrect code");
    expect(done).toEqual([]);
    await enterCode("654321");
    await finished(false);
  });

  test("sets up this browser's own key on a wallet made for it earlier", async () => {
    const app = show({ exists: true, account: account(true) });
    await signIn();
    await finished(true);
    expect(app.setupWalletKey.mock.calls).toEqual([[{ newOwnerPubkey: testOwner().ownerPubKey }]]);
    expect(app.wallet.ownerStore.load()).toEqual(testOwner());
    expect(app.completeDeployment).not.toHaveBeenCalled();
  });

  test("tries the key setup again, not a new wallet, when that fails", async () => {
    let tries = 0;
    const app = show({
      exists: true,
      account: account(true),
      accountApi: { setupWalletKey: async () => { if (++tries === 1) throw new Error("Failed to fetch"); return { removeOwnerGuid: "0x9" }; } },
    });
    await signIn();
    await press("Try again");
    await finished(true);
    expect(tries).toBe(2);
    expect(app.removeDevice).toHaveBeenCalledTimes(1);
    expect(app.completeDeployment).not.toHaveBeenCalled();
  });
});

describe("a browser without the wallet's key", () => {
  const lost = { exists: true, account: account() };

  test("offers the ways back in and sets nothing up", async () => {
    const app = show(lost);
    await signIn();
    await screen.findByRole("button", { name: "Use recovery key" });
    expect(app.completeDeployment).not.toHaveBeenCalled();
    expect(done).toEqual([]);
    expect(steps[steps.length - 1]).toBe("restore");
  });

  test("offers them too when its key was taken off the wallet", async () => {
    show({ ...lost, stored: testOwner(), owner: async () => false });
    await signIn();
    await screen.findByRole("button", { name: "Use recovery key" });
    expect(done).toEqual([]);
  });

  test("replaces the wallet once confirmed, and a retry replaces it too", async () => {
    let tries = 0;
    const completeDeployment = mock(async (_onStep: unknown, _options: object) => {
      if (++tries === 1) throw new Error("deploy failed");
    });
    show({ ...lost, media: { completeDeployment } });
    await signIn();
    await press("Start a new wallet");
    expect(completeDeployment).not.toHaveBeenCalled();
    await press("Start a new wallet");
    await press("Try again");
    await finished(true);
    expect(completeDeployment.mock.calls.map((call) => call[1])).toEqual([{ replace: true }, { replace: true }]);
  });

  test("can sign out and use a different email", async () => {
    show(lost);
    await signIn();
    await press("Use a different email");
    await waitFor(() => expect(emailInput()?.value).toBe(""));
    expect(requests).toContain("DELETE /api/session");
  });
});

describe("when the passkey step fails", () => {
  const failing = (error: Error) => {
    let first = true;
    return mock(async () => {
      if (first) {
        first = false;
        throw error;
      }
    });
  };

  test("says so, keeps the account, and Try again finishes only the wallet", async () => {
    const completeDeployment = failing(Object.assign(new Error("unsupported"), { name: "PasskeyUnsupportedError", reason: "no-prf" }));
    const app = show({ media: { completeDeployment } }, { newAccounts: "register" });
    await enterEmail();
    await screen.findByText("Update the browser.");
    screen.getByText("The account is saved. Sign in again anytime to finish.");
    await press("Try again");
    await finished(true);
    expect(completeDeployment).toHaveBeenCalledTimes(2);
    expect(app.registerEmailAccount).toHaveBeenCalledTimes(1);
  });

  test("offers no retry where passkeys do not exist", async () => {
    show({ media: { completeDeployment: failing(Object.assign(new Error("unsupported"), { name: "PasskeyUnsupportedError", reason: "no-webauthn" })) } }, { newAccounts: "register" });
    await enterEmail();
    await screen.findByText("Open Medialane in a regular browser window.");
    expect(!!screen.queryByRole("button", { name: "Try again" })).toBe(false);
  });
});

describe("someone already signed in", () => {
  test("without a wallet gets one, with no email or code asked", async () => {
    session = testSession({ walletAddress: null });
    const app = show();
    await finished(true);
    expect(app.completeDeployment).toHaveBeenCalledTimes(1);
    expect(app.emailExists).not.toHaveBeenCalled();
  });

  test("with a working wallet finishes once, although finishing checks the wallet again", async () => {
    session = testSession();
    const app = show({ stored: testOwner(), account: account() }, { start: "wallet" });
    await finished(false);
    await settle();
    expect(done).toEqual([{ celebrated: false }]);
    expect(app.completeDeployment).not.toHaveBeenCalled();
  });

  test("with a wallet that never finished deploying finishes it", async () => {
    session = testSession();
    const app = show({ stored: testOwner(), account: account(), deployed: async () => false }, { start: "wallet" });
    await waitFor(() => expect(app.completeDeployment).toHaveBeenCalledTimes(1));
  });

  test("waits until it is known whether the wallet is deployed", async () => {
    session = testSession();
    const app = show({ stored: testOwner(), account: account(), deployed: () => new Promise(() => {}) }, { start: "wallet" });
    await settle();
    expect(app.completeDeployment).not.toHaveBeenCalled();
    expect(done).toEqual([]);
  });

  test("without the key here is asked for the email like anyone else", async () => {
    session = testSession();
    const app = show({ account: account() });
    await settle();
    expect(!!emailInput()).toBe(true);
    expect(app.completeDeployment).not.toHaveBeenCalled();
  });
});

describe("an app that takes accounts from another", () => {
  const linkFrom = { name: "Medialane", url: "https://medialane.example/link", origins: ["https://medialane.example"] };

  test("asks which account to use before making a wallet", async () => {
    const app = show({}, { newAccounts: "register", linkFrom });
    await enterEmail();
    await screen.findByRole("button", { name: "Continue with my Medialane account" });
    expect(app.completeDeployment).not.toHaveBeenCalled();
    expect(steps[steps.length - 1]).toBe("choose");
    await press("Create a new account");
    await finished(true);
    expect(app.completeDeployment).toHaveBeenCalledTimes(1);
  });

  test("does not ask when a wallet setup stopped halfway", async () => {
    const app = show({ exists: true, account: account(), pending: testOwner() }, { linkFrom });
    await signIn();
    await finished(true);
    expect(app.completeDeployment).toHaveBeenCalledTimes(1);
  });

  test("offers the other app first on a browser without the key", async () => {
    show({ exists: true, account: account() }, { linkFrom });
    await signIn();
    await screen.findByRole("button", { name: "Continue with my Medialane account" });
    screen.getByRole("button", { name: "Use recovery key" });
  });
});

test("nothing is set up for someone signed out", async () => {
  const app = show({}, { start: "wallet" });
  await settle();
  expect(app.completeDeployment).not.toHaveBeenCalled();
  expect(app.setupWalletKey).not.toHaveBeenCalled();
});
