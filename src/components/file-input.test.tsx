import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { FileInput } from "./file-input.js";

afterEach(() => cleanup());

function pick(input: HTMLInputElement, name = "photo.jpg") {
  const transfer = new DataTransfer();
  transfer.items.add(new File(["x"], name, { type: "image/jpeg" }));
  input.files = transfer.files;
  fireEvent.change(input);
}

test("a picked file stays on the input after the change handler runs", () => {
  const picked: File[] = [];
  const { container } = render(<FileInput onChange={(event) => picked.push(...Array.from(event.target.files ?? []))} />);
  const input = container.querySelector("input")!;

  pick(input);

  expect(picked.map((file) => file.name)).toEqual(["photo.jpg"]);
  expect(input.files?.length).toBe(1);
});

test("opening the picker clears the previous pick so the same file can be picked again", () => {
  const { container } = render(<FileInput onChange={() => {}} />);
  const input = container.querySelector("input")!;
  pick(input);

  fireEvent.click(input);

  expect(input.files?.length).toBe(0);
});

test("the input is a hidden file input", () => {
  const { container } = render(<FileInput accept="image/*" />);
  const input = container.querySelector("input")!;
  expect(input.type).toBe("file");
  expect(input.className).toBe("hidden");
  expect(input.accept).toBe("image/*");
});

function withUserAgent(userAgent: string, run: () => void) {
  const original = navigator.userAgent;
  Object.defineProperty(navigator, "userAgent", { configurable: true, get: () => userAgent });
  try {
    run();
  } finally {
    Object.defineProperty(navigator, "userAgent", { configurable: true, get: () => original });
  }
}

test("on Android the accept list carries one non-image type so Chrome opens its file chooser, not the photo picker", () => {
  withUserAgent("Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36", () => {
    const { container } = render(<FileInput accept="image/jpeg,image/png,.jpg" />);
    expect(container.querySelector("input")!.accept).toBe("image/jpeg,image/png,.jpg,application/x-medialane-upload");
  });
});

test("elsewhere the accept list is kept as given", () => {
  withUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1", () => {
    const { container } = render(<FileInput accept="image/jpeg,image/png" />);
    expect(container.querySelector("input")!.accept).toBe("image/jpeg,image/png");
  });
});

test("an input with no accept list stays without one on Android", () => {
  withUserAgent("Mozilla/5.0 (Linux; Android 14) Chrome/159.0.0.0 Mobile", () => {
    const { container } = render(<FileInput />);
    expect(container.querySelector("input")!.hasAttribute("accept")).toBe(false);
  });
});
