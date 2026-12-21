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
