import { afterEach, expect, mock, test } from "bun:test";
import type { ReactNode } from "react";

mock.module("next/image", () => ({ default: () => <span /> }));

const { cleanup, fireEvent, render: renderInto } = await import("@testing-library/react");
const { ExchangeGuide, TransferGuide } = await import("./funding-guides.js");

afterEach(() => cleanup());

const ADDRESS = "0x36a8000000000000000000000000000000000020d2";
const noop = () => {};
const render = (guide: ReactNode) => {
  const view = renderInto(<><div id="media-wallet-canvas" />{guide}</>);
  return { ...view, container: document.getElementById("media-wallet-canvas")! };
};
const steps = (container: HTMLElement) => Array.from(container.querySelectorAll("li")).map((li) => li.textContent ?? "");

test("receiving from Binance names its Starknet coins, the network and the account's address", () => {
  const { container, getByText } = render(<ExchangeGuide address={ADDRESS} onBack={noop} onClose={noop} onSend={noop} />);
  fireEvent.click(getByText("Receive from Binance"));
  const text = steps(container).join(" ");
  expect(text).toContain("STRK, USDC or ETH");
  expect(text).toContain("Starknet");
  expect(getByText(ADDRESS)).toBeTruthy();
});

test("Kraken supports only STRK on Starknet, in both directions", () => {
  const { container, getByText, getByLabelText } = render(<ExchangeGuide address={ADDRESS} onBack={noop} onClose={noop} onSend={noop} />);
  for (const row of ["Receive from Kraken", "Send to Kraken"]) {
    fireEvent.click(getByText(row));
    expect(steps(container).join(" ")).toContain("STRK");
    expect(container.textContent).not.toMatch(/USDC|ETH/);
    fireEvent.click(getByLabelText("Back"));
  }
});

test("sending to an exchange shows its steps, not the account's address, and opens Send", () => {
  const onSend = mock(noop);
  const { container, getByText, getByRole, queryByText } = render(<ExchangeGuide address={ADDRESS} onBack={noop} onClose={noop} onSend={onSend} />);
  fireEvent.click(getByText("Send to Binance"));
  expect(steps(container).join(" ")).toContain("withdraw to your bank");
  expect(queryByText(ADDRESS)).toBeNull();
  fireEvent.click(getByRole("button", { name: "Send" }));
  expect(onSend).toHaveBeenCalledTimes(1);
});

test("without anything to send, the steps show without the Send button", () => {
  const { container, getByText, queryByRole } = render(<TransferGuide address={ADDRESS} onBack={noop} onClose={noop} />);
  fireEvent.click(getByText("Send to another wallet"));
  expect(steps(container).length).toBeGreaterThan(0);
  expect(queryByRole("button", { name: "Send" })).toBeNull();
});

test("receiving from another wallet shows the address and the network", () => {
  const { container, getByText } = render(<TransferGuide address={ADDRESS} onBack={noop} onClose={noop} onSend={noop} />);
  fireEvent.click(getByText("Receive from another wallet"));
  expect(getByText(ADDRESS)).toBeTruthy();
  expect(steps(container).join(" ")).toContain("Starknet");
});

test("Back goes from the steps to the choices, then out of the guide", () => {
  const onBack = mock(noop);
  const { getByText, getByLabelText } = render(<ExchangeGuide address={ADDRESS} onBack={onBack} onClose={noop} onSend={noop} />);
  fireEvent.click(getByText("Receive from Kraken"));
  fireEvent.click(getByLabelText("Back"));
  expect(onBack).not.toHaveBeenCalled();
  expect(getByText("Receive from Binance")).toBeTruthy();
  fireEvent.click(getByLabelText("Back"));
  expect(onBack).toHaveBeenCalledTimes(1);
});
