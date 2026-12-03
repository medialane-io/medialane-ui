import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { AddressDisplay } from "./address-display.js";

afterEach(cleanup);

const address = "0x" + "ab".repeat(32);

test("shortens the address by default", () => {
  const { container } = render(<AddressDisplay address={address} showCopy={false} />);
  expect(container.textContent).toBe("0xabab…abab");
});

test("full shows the whole address", () => {
  const { container } = render(<AddressDisplay address={address} full showCopy={false} />);
  expect(container.textContent).toBe(address);
});
