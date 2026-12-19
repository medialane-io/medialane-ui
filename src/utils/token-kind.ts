import { getService, type ApiToken } from "@medialane/sdk";
import type { AssetFamily } from "@medialane/sdk/starknet";
import { msg } from "../i18n/translate.js";

export type AssetKind = "standard" | "edition" | "ticket" | "membership" | "pop";

const VARIANT_KINDS: Partial<Record<string, AssetKind>> = { edition: "edition", ticket: "ticket", club: "membership", pop: "pop" };

/** What a kind is called on its own: as a label above an asset's name and as a filter chip. */
export const ASSET_KIND_LABEL: Record<AssetKind, string> = {
  standard: msg("Asset"),
  edition: msg("Edition"),
  ticket: msg("Ticket"),
  membership: msg("Membership"),
  pop: msg("Credential"),
};

/** What a certificate is called, by the service that issued it. */
export function certificateLabel(service: string | null | undefined): string {
  return service === "certificate-emission" ? msg("Certificate") : msg("Credential");
}

export function detectAssetKind(service: string | null | undefined, standard: string | null | undefined): AssetKind {
  const variant = getService(service)?.uiVariant;
  if (variant) return VARIANT_KINDS[variant] ?? "standard";
  return standard === "ERC1155" ? "edition" : "standard";
}

export function tokenKind(token: ApiToken): AssetKind {
  return detectAssetKind(token.service, token.standard);
}

export function isSoulbound(token: ApiToken): boolean {
  return tokenKind(token) === "pop";
}

/** Families the chain names as services of their own, never remixed as a work. */
const NOT_REMIXED = new Set<AssetFamily>(["edition", "ticket", "membership", "license", "pop"]);

/** Whether an asset is a work that can be remixed, by its kind and, once known, what the chain says it is. */
export function isRemixable(kind: AssetKind, family?: AssetFamily | null): boolean {
  return kind === "standard" && !(family && NOT_REMIXED.has(family));
}
