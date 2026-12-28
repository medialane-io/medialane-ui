import { afterEach, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";

const { NavAccountSheet, useNavAccountSheet } = await import("./nav-shell.js");

afterEach(() => cleanup());

test("the account sheet shows its content once opened and closes on Escape", async () => {
  const view = render(<NavAccountSheet><p>account panel</p></NavAccountSheet>);
  expect(view.queryByText("account panel")).toBeNull();
  act(() => useNavAccountSheet().open());
  expect(await view.findByText("account panel")).toBeTruthy();
  act(() => { fireEvent.keyDown(document, { key: "Escape" }); });
  await waitFor(() => expect(!!view.queryByText("account panel")).toBe(false));
});

test("the nav shell module does not import the animation library statically", async () => {
  const src = await Bun.file(new URL("./nav-shell.tsx", import.meta.url)).text();
  expect(src).not.toMatch(/from "framer-motion"/);
});
