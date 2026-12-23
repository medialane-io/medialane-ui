import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";

const { MediaWalletActions, MediaWalletFeatures, MediaWalletHero } = await import("./media-wallet-showcase.js");

const { AccountSection } = await import("./account-section.js");

afterEach(cleanup);

const ADDRESS = "0x1e125b3322d56de0dabbe77caa0234fe5fce5fa82aa19d69ef38c422a25a2a";
const EXPLORER = "https://explorer.example";

const opened = (click: () => void) => {
  const details: unknown[] = [];
  const onOpen = (e: Event) => details.push((e as CustomEvent).detail);
  document.addEventListener("ml:media-wallet-open", onOpen);
  click();
  document.removeEventListener("ml:media-wallet-open", onOpen);
  return details;
};

test("the header shows the mark, the whole address and the explorer link", () => {
  const { getByTestId, getByText, getByRole } = render(<MediaWalletHero address={ADDRESS} isDeployed explorerUrl={EXPLORER} />);
  expect(getByTestId("media-wallet-icon")).toBeTruthy();
  expect(getByText(ADDRESS)).toBeTruthy();
  expect(getByText("Active")).toBeTruthy();
  expect(getByRole("link", { name: /View on explorer/ }).getAttribute("href")).toBe(`${EXPLORER}/contract/${ADDRESS}`);
});

test("its buttons open the wallet and the ways to add funds", () => {
  const { getByRole } = render(<MediaWalletHero address={ADDRESS} isDeployed explorerUrl={EXPLORER} />);
  expect(opened(() => fireEvent.click(getByRole("button", { name: "Open wallet" })))).toHaveLength(1);
  expect(opened(() => fireEvent.click(getByRole("button", { name: "Add funds" })))).toEqual([{ name: "home", autoOpenFundAccount: true }]);
});

test("a wallet that is not onchain yet reads Setting up, and an unknown one shows no status", () => {
  const { getByText, queryByText, rerender } = render(<MediaWalletHero address={ADDRESS} isDeployed={false} explorerUrl={EXPLORER} />);
  expect(getByText("Setting up")).toBeTruthy();
  rerender(<MediaWalletHero address={ADDRESS} isDeployed={null} explorerUrl={EXPLORER} />);
  expect(queryByText("Setting up")).toBeNull();
  expect(queryByText("Active")).toBeNull();
});

test("the features are information only", () => {
  const { getByText, queryByRole } = render(<MediaWalletFeatures />);
  expect(getByText("Self-custody")).toBeTruthy();
  expect(queryByRole("link")).toBeNull();
  expect(queryByRole("button")).toBeNull();
});

test("the actions show the account's devices and recovery only when known", () => {
  const { getByText, getByRole, queryByText, rerender } = render(<MediaWalletActions devices={2} recoveryReady={false} />);
  expect(getByText("Active: 2")).toBeTruthy();
  expect(getByText("Not set up")).toBeTruthy();
  expect(getByRole("link", { name: "Manage Devices" }).getAttribute("href")).toBe("/settings/devices");
  expect(getByRole("link", { name: "Manage Recovery" }).getAttribute("href")).toBe("/settings/recovery");
  rerender(<MediaWalletActions devices={null} recoveryReady={null} />);
  expect(queryByText(/^Active/)).toBeNull();
  expect(queryByText("Not set up")).toBeNull();
});

test("an app's own actions join the same group", () => {
  const { getByRole } = render(
    <MediaWalletActions devices={null} recoveryReady={null}>
      <AccountSection icon="svg" title="Extra" description="More" destructive>
        <button type="button">Go</button>
      </AccountSection>
    </MediaWalletActions>,
  );
  expect(getByRole("button", { name: "Go" }).closest("section")).toBe(getByRole("link", { name: "Manage Devices" }).closest("section"));
});
