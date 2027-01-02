import { getService, type ApiToken } from "@medialane/sdk";
import type { AssetFamily } from "@medialane/sdk/starknet";
import { msg } from "../i18n/translate.js";
import { IP_TYPE_DATA } from "../data/ip-types.js";

export type AssetKind = "standard" | "edition" | "ticket" | "membership" | "pop" | "passport";

const VARIANT_KINDS: Partial<Record<string, AssetKind>> = { edition: "edition", ticket: "ticket", club: "membership", pop: "pop", passport: "passport" };

/** What a kind is called on its own: as a label above an asset's name and as a filter chip. */
export const ASSET_KIND_LABEL: Record<AssetKind, string> = {
  standard: msg("Asset"),
  edition: msg("Edition"),
  ticket: msg("Ticket"),
  membership: msg("Membership"),
  pop: msg("Certificate"),
  passport: msg("Passport"),
};

/**
 * The label printed above a certificate's name: Certificate when the certificate service issued it; otherwise the asset's
 * own type from its metadata, since these can be any kind of asset; nothing when the metadata names none, or only the default "NFT".
 */
export function certificateLabel(service: string | null | undefined, ipType?: string | null): string | null {
  if (service === "certificate-emission") return msg("Certificate");
  const type = ipType ? IP_TYPE_DATA.find((entry) => entry.label === ipType || entry.apiValue === ipType) : null;
  // "NFT" is the type an asset gets by default, and a word our collectors don't use: it names nothing about the asset.
  return type && type.slug !== "nft" ? type.label : null;
}

export function detectAssetKind(service: string | null | undefined, standard: string | null | undefined): AssetKind {
  const variant = getService(service)?.uiVariant;
  if (variant) return VARIANT_KINDS[variant] ?? "standard";
  return standard === "ERC1155" ? "edition" : "standard";
}

export function tokenKind(token: ApiToken): AssetKind {
  return detectAssetKind(token.service, token.standard);
}

const SOULBOUND = new Set<AssetKind>(["pop", "passport"]);

export function isSoulbound(token: ApiToken): boolean {
  return SOULBOUND.has(tokenKind(token));
}

/** Families the chain names as services of their own, never remixed as a work. */
const NOT_REMIXED = new Set<AssetFamily>(["edition", "ticket", "membership", "license", "pop", "passport"]);

/** Whether an asset is a work that can be remixed, by its kind and, once known, what the chain says it is. */
export function isRemixable(kind: AssetKind, family?: AssetFamily | null): boolean {
  return kind === "standard" && !(family && NOT_REMIXED.has(family));
}
