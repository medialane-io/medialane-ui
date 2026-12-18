type Attribute = { trait_type?: string; value?: unknown };

/** An asset's license as its metadata states it: the one reading every view shares. */
export interface License {
  /** The license type, such as "CC BY-SA"; the token's own field wins over the trait. */
  type: string | null;
  commercial: boolean | null;
  derivatives: "allowed" | "share-alike" | "not-allowed" | null;
  ai: "allowed" | "training-only" | "not-allowed" | null;
  territory: string | null;
  attribution: string | null;
  royalty: string | null;
  /** The traits as written, for views that show them verbatim. */
  raw: { commercialUse: string | null; derivatives: string | null; aiPolicy: string | null; territory: string | null; attribution: string | null; royalty: string | null };
}

export function readLicense(attributes: Attribute[] | null | undefined, licenseType?: string | null): License {
  const list = attributes ?? [];
  const get = (key: string) => {
    const value = list.find((a) => a.trait_type?.toLowerCase() === key)?.value;
    return value === undefined || value === null || value === "" ? null : String(value);
  };
  const raw = {
    commercialUse: get("commercial use"),
    derivatives: get("derivatives"),
    aiPolicy: get("ai policy") ?? get("ai & data mining"),
    territory: get("territory"),
    attribution: get("attribution"),
    royalty: get("royalty"),
  };
  const derivatives = raw.derivatives?.toLowerCase();
  const ai = raw.aiPolicy?.toLowerCase();
  return {
    type: licenseType || get("license"),
    commercial: raw.commercialUse === null ? null : raw.commercialUse.toLowerCase() === "yes",
    derivatives: !derivatives ? null : derivatives === "not allowed" ? "not-allowed" : derivatives === "share-alike" ? "share-alike" : "allowed",
    ai: !ai ? null : ai.includes("not") ? "not-allowed" : ai.includes("only") ? "training-only" : "allowed",
    territory: raw.territory,
    attribution: raw.attribution,
    royalty: raw.royalty,
    raw,
  };
}
