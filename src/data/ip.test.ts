import { expect, test } from "bun:test";
import { LICENSE_TYPES, licenseName } from "./ip.js";

test("a Creative Commons license shows its full name with its code in brackets", () => {
  expect(licenseName("CC BY")).toBe("Creative Commons Attribution (CC BY)");
  expect(licenseName("CC BY-NC-SA")).toBe("Creative Commons Attribution-NonCommercial-ShareAlike (CC BY-NC-SA)");
  expect(licenseName("CC0")).toBe("Creative Commons Zero, Public Domain (CC0)");
});

test("no license label uses a dash between code and name", () => {
  for (const license of LICENSE_TYPES) expect(license.label).not.toContain("—");
});

test("an unknown or empty license value is shown as it is", () => {
  expect(licenseName("My own terms")).toBe("My own terms");
  expect(licenseName(undefined)).toBe("");
});
