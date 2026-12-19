import { expect, test } from "bun:test";
import { windowStatus } from "./event-window.js";

test("a window is upcoming before it starts, active inside it, ended once it ends", () => {
  expect(windowStatus(100, 200, 50)).toBe("upcoming");
  expect(windowStatus(100, 200, 100)).toBe("active");
  expect(windowStatus(100, 200, 200)).toBe("ended");
});

test("a window with one side open is bounded only on the other", () => {
  expect(windowStatus(100, null, 1e9)).toBe("active");
  expect(windowStatus(null, 200, 0)).toBe("active");
  expect(windowStatus(null, 200, 300)).toBe("ended");
});

test("a window with no dates is always open", () => {
  expect(windowStatus(null, null)).toBe("always");
  expect(windowStatus(undefined, undefined)).toBe("always");
});
