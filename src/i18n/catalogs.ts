import type { Catalog } from "./translate.js";

export type CatalogLoader = () => Promise<Catalog>;

const LOADERS: Record<string, CatalogLoader> = {
  pt: async () => (await import("./catalog/pt.js")).default,
};
const NONE: Catalog = {};

export async function loadCatalog(locale: string, loaders: Record<string, CatalogLoader> = LOADERS): Promise<Catalog> {
  const load = loaders[locale];
  return load ? load() : NONE;
}

/** An app's translations on top of the shared ones, for one language. English needs none. */
export function createMessages(own: Record<string, CatalogLoader>): (locale: string) => Promise<Catalog> {
  return async (locale) => {
    const [shared, app] = await Promise.all([loadCatalog(locale), loadCatalog(locale, own)]);
    return { ...shared, ...app };
  };
}
