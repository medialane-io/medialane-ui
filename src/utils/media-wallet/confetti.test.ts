import { expect, test } from "bun:test";

test("confetti loads its library only when fired", async () => {
  const src = await Bun.file(new URL("./confetti.ts", import.meta.url)).text();
  expect(src).not.toMatch(/^import .* from "canvas-confetti"/m);
});
