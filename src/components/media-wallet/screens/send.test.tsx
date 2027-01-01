import { afterEach, expect, mock, test } from "bun:test";

mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/", useRouter: () => ({ push: () => {} }) }));
mock.module("next/image", () => ({ default: () => <div /> }));
globalThis.fetch = (async () => new Response(JSON.stringify({ data: { usd: { STRK: 2 } } }))) as unknown as typeof fetch;

const { act, cleanup, fireEvent, render, waitFor } = await import("@testing-library/react");
const { MediaWalletOverlay, useMediaWallet } = await import("../media-wallet-overlay.js");
const { MedialaneAppProvider } = await import("../../medialane-app.js");
const { I18nProvider } = await import("../../../i18n/provider.js");
const { loadCatalog } = await import("../../../i18n/catalogs.js");
import { PasskeyCancelledError } from "@medialane/sdk";
import { makeT } from "../../../i18n/make-t.js";
import type { MediaWalletAppProps } from "../types.js";
import type { MedialaneApp } from "../../medialane-app.js";
import { SignedIn, TEST_WALLET, testWallet } from "../../../test-wallet.js";

afterEach(() => cleanup());

const RECIPIENT = "0x36a8000000000000000000000000000000000030e3";
const props: MediaWalletAppProps = {
  resolveImage: () => null,
  emailBanner: { href: "/verify", text: () => "" },
  explorerUrl: "https://voyager.online",
  wallet: testWallet().wallet,
};

interface Chain {
  execute?: () => Promise<{ txHash: string }>;
  receipt?: () => Promise<object>;
  locale?: string;
}

/** Opens Send with 1000 STRK in the wallet. `sent` lists the transfers asked for. */
async function openSend({ execute = async () => ({ txHash: "0xtx" }), receipt = async () => ({ execution_status: "SUCCEEDED" }), locale = "en" }: Chain = {}) {
  const messages = await loadCatalog(locale);
  const t = makeT(locale, messages);
  const sent: { recipient: string; amount: string }[] = [];
  const app = {
    getClient: () => ({
      api: {
        tokens: { ownedBy: async () => ({ data: [] }) },
        activity: { wallet: async () => ({ data: [] }), byAddress: async () => ({ data: [] }) },
        intents: { syncTransaction: async () => ({ pending: false }) },
      },
      provider: { callContract: async () => ["0x3635c9adc5dea00000", "0x0"], getTransactionReceipt: receipt },
      createIntent: async (_kind: string, input: { recipient: string; amount: string }) => {
        sent.push(input);
        return { id: `intent-${sent.length}`, calls: [] };
      },
    }),
    getSigner: () => ({ address: TEST_WALLET, execute, signTypedData: async () => [] }),
    walletAddress: TEST_WALLET,
    onRequireWallet: () => {},
  } as unknown as MedialaneApp;
  const view = render(
    <I18nProvider locale={locale} messages={messages}>
      <SignedIn deployed>
        <MedialaneAppProvider value={app}>
          <MediaWalletOverlay {...props} />
        </MedialaneAppProvider>
      </SignedIn>
    </I18nProvider>,
  );
  act(() => useMediaWallet().open({ name: "send" }));
  const recipient = (await view.findByLabelText(t("Recipient"))) as HTMLInputElement;
  const amount = view.getByLabelText(t("Amount")) as HTMLInputElement;
  await view.findByText(`${t("Balance:")} 1000`);
  const review = async (typed = "12,5") => {
    fireEvent.change(recipient, { target: { value: RECIPIENT } });
    fireEvent.change(amount, { target: { value: typed } });
    fireEvent.click(view.getByRole("button", { name: t("Review") }));
    return view.findByRole("heading", { name: t("Review") });
  };
  const send = () => fireEvent.click(view.getByRole("button", { name: "Send" }));
  return { view, sent, review, send };
}

const shown = (view: { queryByText: (text: string) => unknown }, text: string) => !!view.queryByText(text);

test("the review shows the whole recipient address and the amount, and no jargon", async () => {
  const { view, review } = await openSend();
  await review();
  expect(shown(view, RECIPIENT)).toBe(true);
  expect(shown(view, "12.5 STRK")).toBe(true);
  expect(shown(view, "≈ $25.00")).toBe(true);
  for (const jargon of ["Contract", "Call", "Estimated fee"]) expect(shown(view, jargon)).toBe(false);
});

test("going back from the review keeps what was typed", async () => {
  const { view, review } = await openSend();
  await review();
  fireEvent.click(view.getByLabelText("Back"));
  expect((view.getByLabelText("Recipient") as HTMLInputElement).value).toBe(RECIPIENT);
  expect((view.getByLabelText("Amount") as HTMLInputElement).value).toBe("12,5");
});

test("an unclear amount cannot be reviewed", async () => {
  const { view } = await openSend();
  fireEvent.change(view.getByLabelText("Recipient"), { target: { value: RECIPIENT } });
  fireEvent.change(view.getByLabelText("Amount"), { target: { value: "1.234,56" } });
  expect(shown(view, "Enter an amount like 12.5.")).toBe(true);
  expect((view.getByRole("button", { name: "Review" }) as HTMLButtonElement).disabled).toBe(true);
});

test("choosing another token keeps the recipient", async () => {
  const { view } = await openSend();
  fireEvent.change(view.getByLabelText("Recipient"), { target: { value: RECIPIENT } });
  fireEvent.click(view.getByRole("button", { name: "STRK" }));
  fireEvent.click(view.getByRole("button", { name: /USDC/ }));
  expect(!!view.queryByRole("button", { name: "USDC" })).toBe(true);
  expect((view.getByLabelText("Recipient") as HTMLInputElement).value).toBe(RECIPIENT);
});

test("one confirmed review sends one transfer, and the wallet stays open until it ends", async () => {
  const { view, sent, review } = await openSend({ receipt: () => new Promise(() => {}) });
  await review();
  const button = view.getByRole("button", { name: "Send" });
  fireEvent.click(button);
  fireEvent.click(button);
  await view.findByText("Waiting for confirmation");
  expect(sent).toMatchObject([{ recipient: RECIPIENT, amount: "12500000000000000000" }]);
  expect(!!view.queryByRole("button", { name: "Send" })).toBe(false);
  expect(!!view.queryByRole("button", { name: "Review" })).toBe(false);
  fireEvent.keyDown(document, { key: "Escape" });
  act(() => useMediaWallet().close());
  act(() => useMediaWallet().open({ name: "activity" }));
  expect(shown(view, "Waiting for confirmation")).toBe(true);
});

test("a confirmed transfer shows its result, and Back shows Home", async () => {
  const { view, review, send } = await openSend();
  await review();
  send();
  await view.findByText("Transfer completed");
  expect(view.getByText("View transaction ↗").getAttribute("href")).toBe("https://voyager.online/tx/0xtx");
  fireEvent.click(view.getByLabelText("Back"));
  expect(!!view.queryByLabelText("Recipient")).toBe(false);
  expect(!!view.queryByLabelText("Profile and settings")).toBe(true);
});

test("Close on the result closes the wallet", async () => {
  const { view, review, send } = await openSend();
  await review();
  send();
  await view.findByText("Transfer completed");
  fireEvent.click(view.getByRole("button", { name: "Close" }));
  await waitFor(() => expect(!!view.queryByRole("dialog")).toBe(false));
});

test("a transfer that was sent but not confirmed is never offered again", async () => {
  const { view, review, send } = await openSend({ receipt: async () => ({ execution_status: "REVERTED" }) });
  await review();
  send();
  await view.findByText("Transfer not confirmed");
  expect(!!view.queryByText("View transaction ↗")).toBe(true);
  expect(!!view.queryByRole("button", { name: "Try again" })).toBe(false);
  expect(!!view.queryByRole("button", { name: "Send" })).toBe(false);
  fireEvent.click(view.getByLabelText("Back"));
  expect(!!view.queryByLabelText("Recipient")).toBe(false);
});

test("a lost reply points to Activity", async () => {
  const { view, review, send } = await openSend({ execute: () => Promise.reject(new TypeError("Failed to fetch")) });
  await review();
  send();
  await view.findByText("This transfer may have gone through. Check your activity before sending again.");
  expect(!!view.queryByRole("button", { name: "Try again" })).toBe(false);
  fireEvent.click(view.getByRole("button", { name: "Open activity" }));
  expect(!!view.queryByRole("heading", { name: "Activity" })).toBe(true);
});

test("a cancelled passkey can be tried again with the same values", async () => {
  const { view, review, send } = await openSend({ execute: () => Promise.reject(new PasskeyCancelledError()) });
  await review();
  send();
  await view.findByText("Transfer failed");
  fireEvent.click(view.getByRole("button", { name: "Try again" }));
  expect((view.getByLabelText("Recipient") as HTMLInputElement).value).toBe(RECIPIENT);
  expect((view.getByLabelText("Amount") as HTMLInputElement).value).toBe("12,5");
});

test("in Portuguese the review writes the amount with a comma", async () => {
  const { view, sent, review } = await openSend({ locale: "pt", receipt: () => new Promise(() => {}) });
  await review("1,234");
  expect(shown(view, "1,234 STRK")).toBe(true);
  fireEvent.click(view.getByRole("button", { name: "Enviar" }));
  await view.findByText("Aguardando confirmação");
  expect(sent).toMatchObject([{ amount: "1234000000000000000" }]);
});
