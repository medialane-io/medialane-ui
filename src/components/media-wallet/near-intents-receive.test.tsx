import { afterEach, beforeEach, expect, mock, setSystemTime, test } from "bun:test";
import type { NearIntentsStarknetQuoteRequest } from "../../utils/near-intents-starknet.js";

mock.module("next/image", () => ({ default: () => <span /> }));

const { cleanup, fireEvent, render } = await import("@testing-library/react");
const { SWRConfig } = await import("swr");
const { NearIntentsReceive } = await import("./near-intents-receive.js");

const ADDRESS = "0x36a8000000000000000000000000000000000020d2";
const REFUND = "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045";
const DEPOSIT = "0x76b4c56085ED136a8744D52bE956396624a730E8";

const realFetch = globalThis.fetch;
let requests: NearIntentsStarknetQuoteRequest[] = [];
let quote: (request: NearIntentsStarknetQuoteRequest) => Response;
let status: () => Response;
let sendBy: string;

beforeEach(() => {
  requests = [];
  sendBy = new Date(Date.now() + 3 * 60 * 60_000).toISOString();
  quote = (request) =>
    Response.json({ amountIn: request.amount, strk: "768.670296507686602829", usd: "49.924367087878", ...(request.preview ? {} : { depositAddress: DEPOSIT, sendBy }) });
  status = () => Response.json({ status: "waiting" });
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    if (String(url).includes("/status")) return status();
    const request = JSON.parse(String(init?.body)) as NearIntentsStarknetQuoteRequest;
    requests.push(request);
    return quote(request);
  }) as unknown as typeof fetch;
});

afterEach(() => {
  setSystemTime();
  cleanup();
  globalThis.fetch = realFetch;
});

const renderForm = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), errorRetryInterval: 10 }}>
      <div id="media-wallet-canvas" />
      <NearIntentsReceive api="/api/near-intents/starknet" address={ADDRESS} onBack={() => {}} onClose={() => {}} />
    </SWRConfig>,
  );

const fill = (view: ReturnType<typeof renderForm>, amount = "50", refundTo = REFUND) => {
  fireEvent.change(view.getByLabelText("You send"), { target: { value: amount } });
  fireEvent.change(view.getByLabelText("Refund address"), { target: { value: refundTo } });
};

const toDeposit = async () => {
  const view = renderForm();
  fill(view);
  await view.findByText(/768\.67 STRK/);
  fireEvent.click(view.getByText("Continue"));
  await view.findByText(/Waiting for your transfer/);
  return view;
};

test("shows what arrives once the amount and refund address are filled", async () => {
  const view = renderForm();
  expect(view.getByText("Continue").closest("button")!.disabled).toBe(true);
  fill(view);
  expect(await view.findByText(/768\.67 STRK/)).toBeTruthy();
  expect(requests).toEqual([{ coin: "usdc-base", amount: "50", address: ADDRESS, refundTo: REFUND, preview: true }]);
});

test("a comma typed as the decimal point is one", async () => {
  const view = renderForm();
  fill(view, "0,5");
  await view.findByText(/768\.67 STRK/);
  expect(requests[0]!.amount).toBe("0.5");
});

test("a price never stays on screen for a different amount", async () => {
  const view = renderForm();
  fill(view);
  await view.findByText(/768\.67 STRK/);
  fireEvent.change(view.getByLabelText("You send"), { target: { value: "500" } });
  expect(view.queryByText(/768\.67 STRK/)).toBeNull();
  expect(view.getByText("Continue").closest("button")!.disabled).toBe(true);
});

test("choosing another coin clears the refund address, which belongs to the old network", async () => {
  const view = renderForm();
  fill(view);
  fireEvent.click(view.getByText("USDC on Base"));
  fireEvent.click(view.getByText("BTC on Bitcoin"));
  expect((view.getByLabelText("Refund address") as HTMLInputElement).value).toBe("");
  expect((view.getByLabelText("You send") as HTMLInputElement).value).toBe("50");
});

test("Back from the coin list returns to the form as it was", () => {
  const view = renderForm();
  fill(view);
  fireEvent.click(view.getByText("USDC on Base"));
  fireEvent.click(view.getByLabelText("Back"));
  expect((view.getByLabelText("You send") as HTMLInputElement).value).toBe("50");
  expect((view.getByLabelText("Refund address") as HTMLInputElement).value).toBe(REFUND);
});

test("says when the refund address is not for that network", async () => {
  quote = () => Response.json({ problem: "refund-address" }, { status: 400 });
  const view = renderForm();
  fill(view, "50", "abc");
  expect(await view.findByText("Not a valid address on Base.")).toBeTruthy();
  expect(view.getByText("Continue").closest("button")!.disabled).toBe(true);
});

test("says the smallest amount", async () => {
  quote = () => Response.json({ problem: "amount-too-low", minimum: "0.15" }, { status: 400 });
  const view = renderForm();
  fill(view, "0.01");
  expect(await view.findByText("Send at least 0.15 USDC.")).toBeTruthy();
});

test("Continue gives the address, coin, network and time to send by", async () => {
  const view = await toDeposit();
  expect(requests[requests.length - 1]!.preview).toBe(false);
  expect(view.getByText(DEPOSIT)).toBeTruthy();
  expect(view.getByText("Send 50 USDC on Base to this address:")).toBeTruthy();
  expect(view.getByText(/^Use Base only\. Send before /)).toBeTruthy();
});

test("if the address can't be created, the form stays and says so", async () => {
  const view = renderForm();
  fill(view);
  await view.findByText(/768\.67 STRK/);
  quote = () => Response.json({ problem: "unavailable" }, { status: 502 });
  fireEvent.click(view.getByText("Continue"));
  expect(await view.findByText("NEAR Intents can't do this transfer right now. Try another amount or coin.")).toBeTruthy();
  expect(view.queryByText(DEPOSIT)).toBeNull();
});

test("a failed status check keeps the address and checks again", async () => {
  let checks = 0;
  status = () => (++checks === 1 ? new Response("", { status: 502 }) : Response.json({ status: "converting" }));
  const view = await toDeposit();
  expect(view.getByText(DEPOSIT)).toBeTruthy();
  expect(await view.findByText("Converting to STRK…")).toBeTruthy();
});

test("the address goes away once the money arrives or comes back", async () => {
  for (const [result, message] of [["done", "Your STRK is in your account."], ["refunded", "Your USDC was sent back to your refund address."]] as const) {
    status = () => Response.json({ status: result });
    const view = renderForm();
    fill(view);
    await view.findByText(/768\.67 STRK/);
    fireEvent.click(view.getByText("Continue"));
    expect(await view.findByText(message)).toBeTruthy();
    expect(view.queryByText(DEPOSIT)).toBeNull();
    cleanup();
  }
});

test("after the time to send by, the address is no longer shown, even if the phone slept until then", async () => {
  const view = await toDeposit();
  expect(view.getByText(DEPOSIT)).toBeTruthy();
  setSystemTime(Date.parse(sendBy));
  await view.findByText("This address has expired. Don't send to it.", {}, { timeout: 3000 });
  expect(view.queryByText(DEPOSIT)).toBeNull();
  fireEvent.click(view.getByText("Start again"));
  expect(view.getByLabelText("You send")).toBeTruthy();
});

test("an address that has already expired is never shown", async () => {
  sendBy = new Date(Date.now() - 1000).toISOString();
  const view = renderForm();
  fill(view);
  await view.findByText(/768\.67 STRK/);
  fireEvent.click(view.getByText("Continue"));
  const shown: boolean[] = [];
  const observer = new MutationObserver(() => shown.push(view.queryByText(DEPOSIT) !== null));
  observer.observe(view.container, { childList: true, subtree: true });
  await view.findByText("This address has expired. Don't send to it.");
  observer.disconnect();
  expect(shown).not.toContain(true);
});
