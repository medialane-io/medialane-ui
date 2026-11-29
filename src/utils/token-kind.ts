import { getService, type ApiToken } from "@medialane/sdk";

export type AssetKind = "standard" | "edition" | "ticket" | "membership" | "pop";

const VARIANT_KINDS: Partial<Record<string, AssetKind>> = { edition: "edition", ticket: "ticket", club: "membership", pop: "pop" };

export function detectAssetKind(service: string | null | undefined, standard: string | null | undefined): AssetKind {
  const variant = getService(service)?.uiVariant;
  if (variant) return VARIANT_KINDS[variant] ?? "standard";
  return standard === "ERC1155" ? "edition" : "standard";
}

export function tokenKind(token: ApiToken): AssetKind {
  return detectAssetKind((token as ApiToken & { service?: string | null }).service, token.standard);
}

export function isSoulbound(token: ApiToken): boolean {
  return tokenKind(token) === "pop";
}
