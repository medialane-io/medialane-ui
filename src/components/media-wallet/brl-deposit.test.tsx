import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { MedialaneApiError, type ApiBrlDeposit, type BrlDepositParams } from "@medialane/sdk";
import type { MedialaneApp } from "../medialane-app.js";

mock.module("next/image", () => ({ default: () => <span /> }));

const { cleanup, fireEvent, render } = await import("@testing-library/react");
const { SWRConfig } = await import("swr");
const { MedialaneAppProvider } = await import("../medialane-app.js");
const { BrlDeposit } = await import("./brl-deposit.js");
const { I18nProvider } = await import("../../i18n/provider.js");
const { loadCatalog } = await import("../../i18n/catalogs.js");
const messages = { en: {}, pt: await loadCatalog("pt") };

let requests: BrlDepositParams[] = [];
let answer: (params: BrlDepositParams) => Promise<ApiBrlDeposit>;

beforeEach(() => {
  requests = [];
  answer = async ({ centavos }) => ({ reference: "MLAB12CD34", totalCentavos: centavos + 2835, pixCode: "000201PIXCODE" });
});
afterEach(cleanup);

const app = {
  getClient: () => ({
    api: {
      deposits: {
        brlFee: async () => ({ feeCentavos: 2835 }),
        requestBrl: (params: BrlDepositParams) => (requests.push(params), answer(params)),
      },
    },
  }),
} as unknown as MedialaneApp;

test.each([
  ["en", "Add funds in Brazil", "Pay with Pix"],
  ["pt", "Adicionar Fundos no Brasil", "Pagar com Pix"],
] as const)("follows the chosen language: %s", async (locale, title, action) => {
  const view = render(
    <I18nProvider locale={locale} messages={messages[locale]}>
      <MedialaneAppProvider value={app}>
        <div id="media-wallet-canvas" />
        <BrlDeposit onBack={() => {}} onClose={() => {}} />
      </MedialaneAppProvider>
    </I18nProvider>,
  );
  expect(view.getByText(title)).toBeTruthy();
  expect(view.getByText(action)).toBeTruthy();
  expect(document.body.textContent).not.toMatch(/credit|crédito/i);
});

const open = async (amount = "100") => {
  const view = render(
    <MedialaneAppProvider value={app}>
      <SWRConfig value={{ provider: () => new Map() }}>
        <div id="media-wallet-canvas" />
        <BrlDeposit onBack={() => {}} onClose={() => {}} />
      </SWRConfig>
    </MedialaneAppProvider>,
  );
  fireEvent.change(view.getByLabelText("Amount in reais (R$)"), { target: { value: amount } });
  await view.findByText(/28[.,]35$/, { selector: "div:nth-child(2) > dd" });
  return view;
};
const button = (view: Awaited<ReturnType<typeof open>>) => view.getByRole("button", { name: "Pay with Pix" }) as HTMLButtonElement;

test("a Pix deposit shows its code, amount and reference", async () => {
  const view = await open();
  fireEvent.click(button(view));
  expect(await view.findByText("000201PIXCODE")).toBeTruthy();
  expect(view.getByText(/MLAB12CD34/)).toBeTruthy();
  expect(requests).toEqual([{ centavos: 10_000 }]);
});

test("a deposit without an amount can't be requested", async () => {
  expect(button(await open("0")).disabled).toBe(true);
});

test("a quick amount replaces the typed one", async () => {
  const view = await open("70");
  fireEvent.click(view.getByRole("button", { name: "R$ 250" }));
  fireEvent.click(button(view));
  await view.findByText("000201PIXCODE");
  expect(requests).toEqual([{ centavos: 25_000 }]);
});

test("the code is only reported as copied when it was", async () => {
  const written: string[] = [];
  let allowed = false;
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: async (text: string) => { if (!allowed) throw new Error("denied"); written.push(text); } },
  });
  const view = await open();
  fireEvent.click(button(view));
  fireEvent.click(await view.findByRole("button", { name: "Copy Pix code" }));
  await Promise.resolve();
  expect(view.queryByRole("button", { name: "Copied" })).toBeNull();
  allowed = true;
  fireEvent.click(view.getByRole("button", { name: "Copy Pix code" }));
  expect(await view.findByRole("button", { name: "Copied" })).toBeTruthy();
  expect(written).toEqual(["000201PIXCODE"]);
});

test("a refused deposit shows a reason and can be tried again", async () => {
  answer = async () => {
    throw new MedialaneApiError(503, "Unavailable");
  };
  const view = await open();
  fireEvent.click(button(view));
  expect((await view.findByRole("alert")).textContent).toBeTruthy();
  expect(button(view).disabled).toBe(false);
});
