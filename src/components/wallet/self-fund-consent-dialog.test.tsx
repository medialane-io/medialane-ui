import { expect, test, afterEach } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import type { SelfFundConsent, SelfFundFeeEstimate } from "@medialane/sdk/starknet";
import { SelfFundConsentDialog } from "./self-fund-consent-dialog.js";

afterEach(() => cleanup());

function setup() {
  let handler: ((fee: Promise<SelfFundFeeEstimate | null>, reason?: string) => Promise<boolean>) | null = null;
  const consent = { registerHandler: (h: typeof handler) => { handler = h; } } as unknown as SelfFundConsent;
  const view = render(<SelfFundConsentDialog consent={consent} />);
  const ask = (fee: SelfFundFeeEstimate | null, reason?: string) => {
    let answer: Promise<boolean> = Promise.resolve(false);
    act(() => { answer = handler!(Promise.resolve(fee), reason); });
    return answer;
  };
  return { view, ask };
}

const fee = (feeRaw: bigint, balanceRaw: bigint): SelfFundFeeEstimate => ({ feeRaw, balanceRaw, unit: "FRI" }) as SelfFundFeeEstimate;

test("shows the fee and resolves true when the person agrees to pay", async () => {
  const { view, ask } = setup();
  const answer = ask(fee(10n ** 15n, 10n ** 18n), "AVNU is not working right now.");
  expect(await view.findByRole("dialog")).toBeTruthy();
  expect(view.getByText("AVNU is not working right now.")).toBeTruthy();
  fireEvent.click(await view.findByRole("button", { name: /^Pay / }));
  expect(await answer).toBe(true);
});

test("Close without paying resolves false and closes", async () => {
  const { view, ask } = setup();
  const answer = ask(fee(10n ** 15n, 10n ** 18n));
  fireEvent.click(await view.findByRole("button", { name: "Close without paying" }));
  expect(await answer).toBe(false);
  expect(view.queryByRole("dialog")).toBeNull();
});

test("Escape counts as declining", async () => {
  const { view, ask } = setup();
  const answer = ask(null);
  fireEvent.keyDown(await view.findByRole("dialog"), { key: "Escape" });
  expect(await answer).toBe(false);
});

test("paying is off when the balance cannot cover the fee", async () => {
  const { view, ask } = setup();
  ask(fee(10n ** 18n, 10n ** 15n));
  const pay = (await view.findByRole("button", { name: /^Pay / })) as HTMLButtonElement;
  expect(pay.disabled).toBe(true);
  expect(view.getByText(/lower than the fee, so this action waits/)).toBeTruthy();
});
