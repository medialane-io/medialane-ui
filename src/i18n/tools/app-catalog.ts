import { createMessages, type CatalogLoader } from "../catalogs.js";
import { LOCALES } from "../locales.js";
import type { Catalog } from "../translate.js";
import { readSources, scanSentences } from "./scan.js";

export interface AppCatalog {
  /** The app's source directory. */
  src: string;
  catalogs: Record<string, CatalogLoader>;
}

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort().join();
const values = (entry: Catalog[string]) => (typeof entry === "string" ? [entry] : Object.values(entry).filter((value): value is string => value !== undefined));

function sentencesIn(src: string): Set<string> {
  const { sentences, plurals } = scanSentences(readSources(src));
  return new Set([...sentences, ...plurals]);
}

/** The sentences an app shows that have no translation, from the app or from the shared interface. */
export async function missingTranslations({ src, catalogs }: AppCatalog, code: string): Promise<string[]> {
  const messages = await createMessages(catalogs)(code);
  return [...sentencesIn(src)].filter((sentence) => !(sentence in messages)).sort();
}

/** Everything wrong with an app's translations, in every offered language. Empty when they are complete. */
export async function catalogProblems(app: AppCatalog): Promise<string[]> {
  const used = sentencesIn(app.src);
  const problems: string[] = [];
  for (const { code } of LOCALES.filter((locale) => locale.code !== "en")) {
    const load = app.catalogs[code];
    if (!load) problems.push(`${code}: the app has no catalog`);
    for (const [sentence, entry] of Object.entries(load ? await load() : {})) {
      if (!used.has(sentence)) problems.push(`${code}: no longer used: ${sentence}`);
      for (const value of values(entry)) {
        if (value.trim() === "") problems.push(`${code}: empty: ${sentence}`);
        else if (placeholders(value) !== placeholders(sentence)) problems.push(`${code}: different placeholders: ${sentence}`);
      }
    }
    for (const sentence of await missingTranslations(app, code)) problems.push(`${code}: not translated: ${sentence}`);
  }
  return problems;
}
