import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { CanvasDialog } from "./canvas-dialog.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";

afterEach(() => cleanup());

const open = (over: { busy?: boolean } = {}) => {
  let closed = 0;
  const view = render(
    <CanvasDialog open onClose={() => { closed += 1; }} label="Media Wallet" {...over}>
      <button>Inside</button>
    </CanvasDialog>,
  );
  return { view, closed: () => closed };
};

test("it is a dialog named by its label", () => {
  const { view } = open();
  expect(view.getByRole("dialog", { name: "Media Wallet" })).toBeTruthy();
});

test("Escape closes it", () => {
  const { closed } = open();
  fireEvent.keyDown(document, { key: "Escape" });
  expect(closed()).toBe(1);
});

test("Escape does nothing while busy", () => {
  const { view, closed } = open({ busy: true });
  fireEvent.keyDown(document, { key: "Escape" });
  expect(closed()).toBe(0);
  expect(!!view.queryByRole("dialog")).toBe(true);
});

test("focus goes to the window, not to its first button", () => {
  const { view } = open();
  expect(document.activeElement === view.getByRole("dialog")).toBe(true);
});

test("a dialog opened later is on top", () => {
  const both = (second: boolean) => (
    <>
      <Dialog open={second}><DialogContent aria-describedby={undefined}><DialogTitle>Second</DialogTitle></DialogContent></Dialog>
      <CanvasDialog open onClose={() => {}} label="First">content</CanvasDialog>
    </>
  );
  const view = render(both(false));
  view.rerender(both(true));
  const first = document.querySelector("[data-canvas-dialog]")!;
  const second = view.getByRole("dialog", { name: "Second" });
  expect(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(first.classList.contains("z-50")).toBe(true);
  expect(second.classList.contains("z-50")).toBe(true);
});
