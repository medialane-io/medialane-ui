import { afterEach, expect, test } from "bun:test";
import { cleanup, render, waitFor } from "@testing-library/react";
import { MarkdownText } from "./markdown-text.js";

afterEach(() => cleanup());

test("the markdown renderer is not part of the component's static imports", async () => {
  const src = await Bun.file(new URL("./markdown-text.tsx", import.meta.url)).text();
  expect(src).not.toMatch(/from "react-markdown"/);
});

test("the text is readable at once, then renders as markdown with links opening in a new tab", async () => {
  const view = render(<MarkdownText text={"Hello **world** [site](https://example.com)"} />);
  expect(view.container.textContent).toContain("Hello");
  await waitFor(() => expect(view.container.querySelector("strong")?.textContent).toBe("world"));
  const link = view.container.querySelector("a");
  expect(link?.getAttribute("target")).toBe("_blank");
  expect(link?.getAttribute("rel")).toBe("noopener noreferrer");
});
