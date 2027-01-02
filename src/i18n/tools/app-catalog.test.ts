import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Catalog } from "../translate.js";
import { catalogProblems, missingTranslations } from "./app-catalog.js";

const src = mkdtempSync(join(tmpdir(), "app-catalog-"));
writeFileSync(join(src, "page.tsx"), 't("Hello {name}"); t("Cancel"); t.plural("{count} zebra", "{count} zebras", n);');
afterAll(() => rmSync(src, { recursive: true }));

const check = (pt: Catalog) => catalogProblems({ src, catalogs: { pt: async () => pt } });
const COMPLETE: Catalog = { "Hello {name}": "Olá {name}", "{count} zebra": { one: "{count} zebra", other: "{count} zebras" } };

test("a complete catalog has no problems, and shared sentences need no translation of their own", async () => {
  expect(await check(COMPLETE)).toEqual([]);
});

test("names every kind of problem", async () => {
  expect(await check({ ...COMPLETE, "Hello {name}": "Olá {nome}" })).toEqual(["pt: different placeholders: Hello {name}"]);
  expect(await check({ ...COMPLETE, "Hello {name}": " " })).toEqual(["pt: empty: Hello {name}"]);
  expect(await check({ ...COMPLETE, Gone: "Foi" })).toEqual(["pt: no longer used: Gone"]);
  expect(await check({ "Hello {name}": "Olá {name}" })).toEqual(["pt: not translated: {count} zebra"]);
  expect(await catalogProblems({ src, catalogs: {} })).toContain("pt: the app has no catalog");
});

test("lists what is missing for one language", async () => {
  expect(await missingTranslations({ src, catalogs: {} }, "pt")).toEqual(["Hello {name}", "{count} zebra"]);
});
