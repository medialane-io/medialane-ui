import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { computeOwnerGuid } from "@medialane/sdk/starknet";
import { DevicesSection } from "./devices-section.js";

afterEach(cleanup);

const owners = [
  { guid: computeOwnerGuid("0x1"), storedValue: "0x1", type: "Starknet" },
  { guid: "0x" + "22".repeat(16), storedValue: "0x2", type: "Starknet" },
];
const loadSealed = () => ({ address: "0xabc", ownerPubKey: "0x1" }) as never;

const setup = (removeDevice: (sealed: unknown, guid: string) => Promise<unknown>) =>
  render(<DevicesSection walletAddress="0xabc" wallet={{ getOwners: async () => owners, addDevice: async () => {}, removeDevice } as never} loadSealed={loadSealed} />);

test("the device in use is named and cannot be removed", async () => {
  const view = setup(async () => {});
  await waitFor(() => expect(view.getByText("This device")).toBeTruthy());
  expect(view.getAllByRole("button", { name: "Remove" })).toHaveLength(1);
});

test("removing a device asks first, and cancelling keeps it", async () => {
  const removed: string[] = [];
  const view = setup(async (_, guid) => removed.push(guid));
  await waitFor(() => view.getAllByRole("button", { name: "Remove" }));
  fireEvent.click(view.getAllByRole("button", { name: "Remove" })[0]!);
  expect(view.getByText("Remove this device from the account?")).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "Cancel" }));
  await waitFor(() => expect(!!view.queryByRole("dialog")).toBe(false));
  expect(removed).toEqual([]);
});

test("confirming removes the chosen device and closes the dialog", async () => {
  const removed: string[] = [];
  const view = setup(async (_, guid) => removed.push(guid));
  await waitFor(() => view.getAllByRole("button", { name: "Remove" }));
  fireEvent.click(view.getAllByRole("button", { name: "Remove" })[0]!);
  fireEvent.click(view.getByRole("button", { name: "Remove device" }));
  await waitFor(() => expect(!!view.queryByRole("dialog")).toBe(false));
  expect(removed).toEqual([owners[1]!.guid]);
});

test("a failed removal stays in the dialog with its error", async () => {
  const view = setup(async () => { throw new Error("boom"); });
  await waitFor(() => view.getAllByRole("button", { name: "Remove" }));
  fireEvent.click(view.getAllByRole("button", { name: "Remove" })[0]!);
  fireEvent.click(view.getByRole("button", { name: "Remove device" }));
  await waitFor(() => expect(view.container.ownerDocument.querySelector("[role=dialog] .text-destructive")).toBeTruthy());
  expect(view.getByRole("dialog")).toBeTruthy();
});
