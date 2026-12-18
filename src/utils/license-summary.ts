import { readLicense } from "./license.js";

type Attr = { trait_type?: string; value?: string };

/** The license's terms in one sentence, or null when the asset states none. */
export function licenseSummary(attributes: Attr[]): string | null {
  const license = readLicense(attributes);
  if (license.commercial === null && !license.derivatives && !license.ai) return null;

  const remix =
    license.derivatives === "not-allowed"
      ? "No remixing"
      : license.commercial
        ? "Open to remix and commercial use"
        : "Open to remix";
  const where = license.territory ? `, ${license.territory.toLowerCase()}` : "";
  const aiClause = license.ai === "not-allowed" ? " — no AI training" : "";
  return `${remix}${where}${aiClause}.`;
}
