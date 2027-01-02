import { expect, test } from "bun:test";
import { createMessages } from "./catalogs.js";

test("only the active language is loaded, and English loads none", async () => {
  const loaded: string[] = [];
  const messages = createMessages({
    pt: async () => (loaded.push("pt"), {}),
    es: async () => (loaded.push("es"), {}),
  });
  expect(await messages("en")).toEqual({});
  expect(loaded).toEqual([]);
  await messages("pt");
  expect(loaded).toEqual(["pt"]);
});

test("an app adds to the shared translations, and its own wins", async () => {
  const messages = await createMessages({ pt: async () => ({ Cancel: "Desistir", "Only in the app": "Só no app" }) })("pt");
  expect(messages["Only in the app"]).toBe("Só no app");
  expect(messages.Cancel).toBe("Desistir");
  expect(messages.Settings).toBeString();
});
