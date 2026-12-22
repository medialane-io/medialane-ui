import { afterEach, describe, expect, mock, test } from "bun:test";
import type { ReactNode } from "react";
import { assetHref } from "@medialane/sdk";

mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/asset/starknet/0xc/1", useRouter: () => ({ push: () => {} }) }));
globalThis.fetch = (async () => new Response(JSON.stringify({ data: { usd: {} } }))) as unknown as typeof fetch;

const { act, cleanup, fireEvent, render, screen, waitFor } = await import("@testing-library/react");
const { createFakeMarketplaceApp } = await import("../../testing/fake-marketplace-app.js");
const { OfferDialog } = await import("./offer-dialog.js");
const { ListingDialog } = await import("./listing-dialog.js");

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

    test("close is ignored while busy", async () => {
      control.hang = true;
      let closes = 0;
      render(<>{dialog.render(() => { closes++; })}</>, { wrapper: Wrapper });
      await submitPrice(dialog.submit, "5");
      fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
      expect(closes).toBe(0);
    });
  });
}

for (const [label, href] of [["Return to asset", assetHref("STARKNET", "0xc", "1")], ["View marketplace", "/marketplace"]] as const) {
  test(`after listing, ${label} links on, closes the dialog and refreshes once`, async () => {
    const opens: boolean[] = [];
    let refreshed = 0;
    render(<ListingDialog open onOpenChange={(v) => opens.push(v)} onSuccess={() => { refreshed++; }} assetContract="0xc" tokenId="1" tokenStandard="ERC721" />, { wrapper: Wrapper });
    await submitPrice("Sell", "5");
    const link = await screen.findByRole("link", { name: label });
    expect(link.getAttribute("href")).toBe(href);
    link.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(link);
    expect(opens).toEqual([false]);
    expect(refreshed).toBe(1);
    expect(screen.queryByRole("button", { name: "Done" })).toBeNull();
  });
}
