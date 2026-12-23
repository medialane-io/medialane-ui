import { afterEach, describe, expect, mock, test } from "bun:test";

mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/", useRouter: () => ({ push: () => {} }) }));

const { act, cleanup, fireEvent, render, screen, waitFor } = await import("@testing-library/react");
const { createFakeMarketplaceApp } = await import("../../testing/fake-marketplace-app.js");
const { TransferAssetDialog } = await import("./transfer-asset-dialog.js");

const { control, Wrapper } = createFakeMarketplaceApp();
afterEach(() => {
  cleanup();
  control.clear();
});

function show(onOpenChange: (v: boolean) => void = () => {}) {
  render(<TransferAssetDialog open onOpenChange={onOpenChange} contractAddress="0xc" tokenId="1" tokenStandard="ERC721" />, { wrapper: Wrapper });
}

async function confirmTransfer(to: string) {
  fireEvent.change(screen.getByPlaceholderText("0x…"), { target: { value: to } });
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: /^Transfer$/ })); });
  await screen.findByText("Transfer this asset?");
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: /^Transfer$/ })); });
}

const transfers = () => control.intents.filter((i) => i.kind === "transfer-nft").map((i) => i.params);

describe("TransferAssetDialog", () => {
  test("confirming sends the token to the recipient from the connected wallet", async () => {
    show();
    await confirmTransfer("0x123");
    await screen.findByText("Close", { selector: "button" });
    expect(transfers()).toEqual([{ owner: "0xabc", contractAddress: "0xc", tokenId: "1", recipient: "0x123", tokenStandard: "ERC721" }]);
    expect(control.executed).toHaveLength(1);
  });

  test("a refused transaction stays on the confirm step with an error, ready to try again", async () => {
    control.refuseExecute = true;
    show();
    await confirmTransfer("0x123");
    await screen.findByText(/Share reference/);
    expect(screen.getByText("Transfer this asset?")).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Transfer$/ })).toBeTruthy();
    expect(control.executed).toHaveLength(0);
  });

  test("close is ignored while busy", async () => {
    control.hang = true;
    let closes = 0;
    show(() => { closes++; });
    await confirmTransfer("0x123");
    await waitFor(() => expect(control.intents).toHaveLength(1));
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    expect(closes).toBe(0);
  });
});
