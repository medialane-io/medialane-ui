import { expect, test } from "bun:test";
import { stampLines, stampLook } from "./passport-stamp.js";

test("a stamp looks the same however its address is written", () => {
  expect(stampLook("0x0abc")).toEqual(stampLook("0xABC"));
  expect(Math.abs(stampLook("0xabc").turn)).toBeLessThanOrEqual(9);
});

test("a name is set in up to three short lines", () => {
  expect(stampLines("Rio")).toEqual(["Rio"]);
  expect(stampLines("Night Tour São Paulo")).toEqual(["Night Tour", "São Paulo"]);
});

test("a long name is cut, never dropped", () => {
  expect(stampLines("Internationalisation")).toEqual(["Internatio…"]);
  expect(stampLines("One day conference about many different things")).toEqual(["One day", "conference", "about many…"]);
});
