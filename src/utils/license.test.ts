import { expect, test } from "bun:test";
import { readLicense } from "./license.js";

const attrs = (o: Record<string, string>) => Object.entries(o).map(([trait_type, value]) => ({ trait_type, value }));

test("the license traits read the same whatever their case", () => {
  const license = readLicense(attrs({ License: "CC BY-SA", "commercial use": "Yes", DERIVATIVES: "Share-Alike", "AI Policy": "Training Only", Territory: "Worldwide", Attribution: "Required", Royalty: "5%" }));
  expect(license).toEqual({
    type: "CC BY-SA", commercial: true, derivatives: "share-alike", ai: "training-only", territory: "Worldwide", attribution: "Required", royalty: "5%",
    raw: { commercialUse: "Yes", derivatives: "Share-Alike", aiPolicy: "Training Only", territory: "Worldwide", attribution: "Required", royalty: "5%" },
  });
});

test("refusals read as refusals", () => {
  const license = readLicense(attrs({ "Commercial Use": "No", Derivatives: "Not Allowed", "AI & Data Mining": "Not allowed" }));
  expect([license.commercial, license.derivatives, license.ai]).toEqual([false, "not-allowed", "not-allowed"]);
});

test("missing traits read as unknown, and the token's own license type wins over the trait", () => {
  const license = readLicense([], "CC0");
  expect([license.type, license.commercial, license.derivatives, license.ai, license.territory]).toEqual(["CC0", null, null, null, null]);
  expect(readLicense(attrs({ License: "MIT" }), "CC BY").type).toBe("CC BY");
});
