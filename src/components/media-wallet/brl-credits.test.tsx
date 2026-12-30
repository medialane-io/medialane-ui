import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { MedialaneApiError, type ApiCreditOrder, type CreditOrderParams } from "@medialane/sdk";
import type { MedialaneApp } from "../medialane-app.js";

mock.module("next/image", () => ({ default: () => <span /> }));

const { cleanup, fireEvent, render } = await import("@testing-library/react");
const { SWRConfig } = await import("swr");
const { MedialaneAppProvider } = await import("../medialane-app.js");
const { BrlCredits } = await import("./brl-credits.js");
const { I18nProvider } = await import("../../i18n/provider.js");
const { loadCatalog } = await import("../../i18n/catalogs.js");
const messages = { en: {}, pt: await loadCatalog("pt") };

let orders: CreditOrderParams[] = [];
let answer: (params: CreditOrderParams) => Promise<ApiCreditOrder>;

beforeEach(() => {
  orders = [];
  answer = async ({ method, credits }) => ({ reference: "MLAB12CD34", credits, centavos: 31181, pixCode: method === "pix" ? "000201PIXCODE" : null });
});
afterEach(cleanup);

const app = {
  getClient: () => ({
    api: {
      credits: {
        brlPrice: async () => ({ centavosPerCredit: 5.6691, feeCentavos: 2835 }),
        order: (params: CreditOrderParams) => (orders.push(params), answer(params)),
      },
    },
  }),
} as unknown as MedialaneApp;

test.each([
  ["en", "Add funds in Brazil", "Total, fees included"],
  ["pt", "Adicionar Fundos no Brasil", "Total, taxas incluídas"],
] as const)("follows the chosen language: %s", async (locale, title, total) => {
  const view = render(
    <I18nProvider locale={locale} messages={messages[locale]}>
      <MedialaneAppProvider value={app}>
        <div id="media-wallet-canvas" />
        <BrlCredits onBack={() => {}} onClose={() => {}} />
      </MedialaneAppProvider>
    </I18nProvider>,
  );
  expect(view.getByText(title)).toBeTruthy();
  expect(view.getByText(total)).toBeTruthy();
});

const open = async (credits = "5000") => {
  const view = render(
    <MedialaneAppProvider value={app}>
      <SWRConfig value={{ provider: () => new Map() }}>
        <div id="media-wallet-canvas" />
        <BrlCredits onBack={() => {}} onClose={() => {}} />
      </SWRConfig>
    </MedialaneAppProvider>,
  );
  fireEvent.change(view.getByLabelText("Credits"), { target: { value: credits } });
  await view.findByText(/311[.,]81|28[.,]35/);
  return view;
};
const button = (view: Awaited<ReturnType<typeof open>>) => view.getByRole("button", { name: "Continue" }) as HTMLButtonElement;

test("a Pix order shows its code, amount and reference", async () => {
  const view = await open();
  fireEvent.click(button(view));
  expect(await view.findByText("000201PIXCODE")).toBeTruthy();
  expect(view.getByText(/MLAB12CD34/)).toBeTruthy();
  expect(orders).toEqual([{ method: "pix", credits: 5000 }]);
});

test("an order without credits can't be placed", async () => {
  expect(button(await open("0")).disabled).toBe(true);
});

test("a boleto needs every payer field and is sent by email", async () => {
  const view = await open();
  fireEvent.click(view.getByRole("button", { name: "Boleto" }));
  expect(button(view).disabled).toBe(true);
  for (const [label, value] of [["Full name or company", "Ana"], ["CPF or CNPJ", "52998224725"], ["Address", "Rua A, 1"], ["CEP", "01310100"]] as const) {
    fireEvent.change(view.getByLabelText(label), { target: { value } });
  }
  fireEvent.click(button(view));
  expect(await view.findByText(/The boleto arrives by email/)).toBeTruthy();
  expect(orders).toEqual([
    { method: "boleto", credits: 5000, payer: { name: "Ana", taxId: "52998224725", address: "Rua A, 1", postalCode: "01310100" } },
  ]);
});

test("a refused order shows the reason and can be corrected", async () => {
  answer = async () => {
    throw new MedialaneApiError(400, "Bad request", undefined, { error: "Check the CPF or CNPJ." });
  };
  const view = await open();
  fireEvent.click(button(view));
  expect(await view.findByText("Check the CPF or CNPJ and the CEP.")).toBeTruthy();
  expect(button(view).disabled).toBe(false);
});
