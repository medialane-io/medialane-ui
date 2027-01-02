import { afterEach, describe, expect, mock, test } from "bun:test";
import type { ReactNode } from "react";
import { assetHref } from "@medialane/sdk";

mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/asset/starknet/0xc/1", useRouter: () => ({ push: () => {} }) }));
globalThis.fetch = (async () => new Response(JSON.stringify({ data: { usd: {} } }))) as unknown as typeof fetch;

const { act, cleanup, fireEvent, render, screen, waitFor } = await import("@testing-library/react");
const { createFakeMarketplaceApp } = await import("../../testing/fake-marketplace-app.js");
const { OfferDialog } = await import("./offer-dialog.js");
const { ListingDialog } = await import("./listing-dialog.js");
const { I18nProvider } = await import("../../i18n/provider.js");
const { default: pt } = await import("../../i18n/catalog/pt.js");

const { control, Wrapper } = createFakeMarketplaceApp();
afterEach(() => {
  cleanup();
  control.clear();
});

const DIALOGS: Array<{ name: string; kind: string; submit: string; render: (onOpenChange: (v: boolean) => void) => ReactNode }> = [
  { name: "OfferDialog", kind: "offer", submit: "Submit offer", render: (onOpenChange) => <OfferDialog open onOpenChange={onOpenChange} assetContract="0xc" tokenId="1" tokenStandard="ERC721" /> },
  { name: "ListingDialog", kind: "listing", submit: "Sell", render: (onOpenChange) => <ListingDialog open onOpenChange={onOpenChange} assetContract="0xc" tokenId="1" tokenStandard="ERC721" /> },
];

async function submitPrice(submit: string, price: string) {
  fireEvent.change(screen.getByPlaceholderText("0.00"), { target: { value: price } });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${submit}$`) }));
  });
  await waitFor(() => expect(control.intents.length).toBeGreaterThan(0));
}

for (const dialog of DIALOGS) {
  describe(dialog.name, () => {
    test("submitting signs the order and sends it once", async () => {
      render(<>{dialog.render(() => {})}</>, { wrapper: Wrapper });
      await submitPrice(dialog.submit, "5");
      await waitFor(() => expect(control.executed).toHaveLength(1));
      expect(control.intents.map((i) => i.kind)).toEqual([dialog.kind]);
      expect(control.signatures).toBe(1);
    });

    test("a refused signature stays on the form with an error and the price kept", async () => {
      control.refuseSignature = true;
      render(<>{dialog.render(() => {})}</>, { wrapper: Wrapper });
      await submitPrice(dialog.submit, "5");
      await screen.findByText(/Share reference/);
      expect((screen.getByPlaceholderText("0.00") as HTMLInputElement).value).toBe("5");
      expect(control.executed).toHaveLength(0);
    });

    test("a failure after the order was sent offers Try again", async () => {
      control.failAfterSubmit = true;
      render(<>{dialog.render(() => {})}</>, { wrapper: Wrapper });
      await submitPrice(dialog.submit, "5");
      fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
      await screen.findByPlaceholderText("0.00");
    });

    test("while busy there is no close button and Escape is ignored", async () => {
      control.hang = true;
      let closes = 0;
      render(<>{dialog.render(() => { closes++; })}</>, { wrapper: Wrapper });
      expect(screen.getByRole("button", { name: "Close" })).toBeTruthy();
      await submitPrice(dialog.submit, "5");
      expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
      fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
      expect(closes).toBe(0);
    });
  });
}

async function listed(props: Partial<Parameters<typeof ListingDialog>[0]> = {}) {
  const log = { opens: [] as boolean[], refreshed: 0 };
  render(<ListingDialog open onOpenChange={(v) => log.opens.push(v)} onSuccess={() => { log.refreshed++; }} assetContract="0xc" tokenId="1" tokenStandard="ERC721" {...props} />, { wrapper: Wrapper });
  await submitPrice("Sell", "5");
  await screen.findByText("Listing created");
  return log;
}

const FINISHED = { opens: [false], refreshed: 1 };

for (const [label, href] of [["View asset", assetHref("STARKNET", "0xc", "1")], ["View marketplace", "/marketplace"]] as const) {
  test(`after listing, ${label} links on, closes the dialog and refreshes once`, async () => {
    const log = await listed();
    const link = screen.getByRole("link", { name: label });
    expect(link.getAttribute("href")).toBe(href);
    link.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(link);
    expect(log).toEqual(FINISHED);
  });
}

test("after listing away from the asset's page, Close stays on the page", async () => {
  const log = await listed();
  expect(screen.queryByText("Return to asset")).toBeNull();
  fireEvent.click(screen.getByText("Close", { selector: "button" }));
  expect(log).toEqual(FINISHED);
});

test("after listing on the asset's page, Return to asset closes the dialog", async () => {
  const log = await listed({ onAssetPage: true });
  expect(screen.queryByText("View asset")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Return to asset" }));
  expect(log).toEqual(FINISHED);
});

test("after listing, the close button closes the dialog and refreshes once", async () => {
  const log = await listed();
  fireEvent.click(screen.getByText("Close", { selector: "span" }));
  expect(log).toEqual(FINISHED);
});

for (const dialog of DIALOGS) {
  test(`${dialog.name}: the close button works after success and after a failed order`, async () => {
    for (const fail of [false, true]) {
      control.clear();
      control.failAfterSubmit = fail;
      const opens: boolean[] = [];
      const view = render(<>{dialog.render((v) => opens.push(v))}</>, { wrapper: Wrapper });
      await submitPrice(dialog.submit, "5");
      await (fail ? screen.findByRole("button", { name: "Try again" }) : screen.findByText("Close", { selector: "button" }));
      fireEvent.click(screen.getByText("Close", { selector: "span" }));
      expect(opens).toEqual([false]);
      view.unmount();
    }
  });
}

for (const [standard, listing, offer] of [["ERC721", "Preço", "Preço da oferta"], ["ERC1155", "Preço por cópia", "Preço por cópia"]] as const) {
  test(`the price label is translated for ${standard}`, async () => {
    const shared = { open: true, onOpenChange: () => {}, assetContract: "0xc", tokenId: "1", tokenStandard: standard };
    for (const [dialog, label] of [[<ListingDialog {...shared} />, listing], [<OfferDialog {...shared} />, offer]] as const) {
      const view = render(<I18nProvider locale="pt" messages={pt}>{dialog}</I18nProvider>, { wrapper: Wrapper });
      expect(await screen.findByText(label)).toBeTruthy();
      view.unmount();
    }
  });
}

test("a listing cannot ask for more copies than the seller owns", async () => {
  render(<ListingDialog open onOpenChange={() => {}} assetContract="0xc" tokenId="1" tokenStandard="ERC1155" quantityOwned={88} />, { wrapper: Wrapper });
  fireEvent.change(screen.getByPlaceholderText("1"), { target: { value: "89" } });
  fireEvent.change(screen.getByPlaceholderText("0.00"), { target: { value: "5" } });
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: /^Sell$/ })); });
  await waitFor(() => expect(screen.getAllByText("88 owned")).toHaveLength(2));
  expect(control.intents).toEqual([]);

  fireEvent.change(screen.getByPlaceholderText("1"), { target: { value: "88" } });
  await submitPrice("Sell", "5");
  expect(control.intents[0]?.params.amount).toBe("88");
});
