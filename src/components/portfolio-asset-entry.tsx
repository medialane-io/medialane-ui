"use client";

import { useState, type ReactNode } from "react";
import type { ApiToken, Chain } from "@medialane/sdk";
import { assetHref as buildAssetHref, collectionHref as buildCollectionHref } from "@medialane/sdk";
import type { AssetFamily, AssetOrigin } from "@medialane/sdk/starknet";
import {
  Archive, ArrowUpRight, Award, Check, Fingerprint, Handshake, Layers, Loader2, Send, Share2, Tag, Ticket, Users, XCircle,
  type LucideIcon,
} from "lucide-react";
import Link from "./link.js";
import { ActionButton } from "./action-button.js";
import { AnimatedTokenMedia } from "./animated-token-media.js";
import { AccountName } from "./asset-origin-line.js";
import { licensePills } from "./asset-license-summary.js";
import { CurrencyIcon } from "./currency-icon.js";
import { IP_TYPE_CONFIG } from "./ip-type-badge.js";
import { CARD_MAIN_BUTTON } from "./card-classes.js";
import type { PortfolioAssetActions } from "./marketplace/portfolio-actions.js";
import { isLivingRenderCollection } from "../data/living-render-collections.js";
import { assetAttributes } from "../utils/asset-attributes.js";
import { formatDisplayPrice } from "../utils/format.js";
import { cn } from "../utils/cn.js";
import { useCollectionProfile } from "../utils/use-profiles.js";
import { useGatedContent } from "../utils/use-gated-content.js";
import { isSameAddress } from "../utils/same-address.js";
import { isSoulbound, tokenKind } from "../utils/token-kind.js";
import { useImageUrl } from "../utils/use-image-url.js";
import { shareOrCopy } from "../utils/share.js";
import { useLocale, useT } from "../i18n/provider.js";
import { useFormat } from "../i18n/use-format.js";
import { msg } from "../i18n/translate.js";

/** Who stands behind an asset, by what the chain says it is. */
const BY: Record<Exclude<AssetFamily, "external">, string> = {
  "ip-nft": msg("Created by"),
  edition: msg("Created by"),
  pop: msg("Issued by"),
  drop: msg("Released by"),
  ticket: msg("Organized by"),
  membership: msg("Organized by"),
  license: msg("Licensed by"),
};

/** The kinds the chain tells apart, with the icons their services use on the launchpad. */
const KIND: Partial<Record<AssetFamily, { label: string; icon: LucideIcon }>> = {
  edition: { label: msg("Edition"), icon: Layers },
  ticket: { label: msg("Ticket"), icon: Ticket },
  membership: { label: msg("Membership"), icon: Users },
  license: { label: msg("License"), icon: Handshake },
};

const DETAILS_SHOWN = 3;

/** A creator named in the metadata is the minter's own claim; who made the asset comes from the chain. */
const UNTRUSTED_TRAITS = new Set(["creator", "creator address", "author address", "minter"]);
const ADDRESS = /^0x[0-9a-fA-F]{30,64}$/;

interface Row {
  label: string;
  value: ReactNode;
}

export interface PortfolioAssetEntryProps {
  token: ApiToken;
  /** The account whose portfolio this is. */
  holder: string;
  /** What the chain says the asset is and who made it; null while unknown. */
  origin: AssetOrigin | null;
  actions?: Pick<PortfolioAssetActions, "list" | "transfer" | "cancel">;
}

/**
 * An owned asset as a card: square media, what it is and where it belongs, then one list of what is known about it —
 * who made it and when, its dates, quantity, price, license, details and holder content — and what the owner can do.
 * On phones the media is a thumbnail beside the name.
 */
export function PortfolioAssetEntry({ token, holder, origin, actions }: PortfolioAssetEntryProps) {
  const t = useT();
  const format = useFormat();
  const resolveImage = useImageUrl();
  const locale = useLocale();
  const { profile } = useCollectionProfile(token.contractAddress);
  const gated = useGatedContent(profile?.hasGatedContent ? token.contractAddress : undefined);
  const [copied, setCopied] = useState(false);

  const chain = token.chain.toUpperCase() as Chain;
  const href = buildAssetHref(chain, token.contractAddress, token.tokenId);
  const name = token.metadata?.name || `Token #${token.tokenId}`;
  const archived = !!token.isArchived;
  const indexing = token.metadataStatus === "PENDING" || token.metadataStatus === "FETCHING";
  const family = origin?.family ?? null;
  const soulbound = origin?.soulbound ?? isSoulbound(token);
  const own = isSameAddress(origin?.creator, holder);
  const listing = archived ? undefined : token.activeOrders?.find((o) => o.offer.itemType === "ERC721" || o.offer.itemType === "ERC1155");
  const { attributes, isDisplayAttr } = assetAttributes(token.metadata?.attributes);
  const details = attributes.filter(
    (a) => isDisplayAttr(a) && a.trait_type && !UNTRUSTED_TRAITS.has(a.trait_type.toLowerCase()) && a.value !== undefined && a.value !== "" && !ADDRESS.test(String(a.value)),
  );
  const terms = licensePills(attributes).map((pill) => t(pill.label));
  const licenseType = token.metadata?.licenseType || null;
  const quantity = token.standard === "ERC1155" ? Number(token.balances?.find((b) => isSameAddress(b.owner, holder))?.amount ?? 0) : 0;
  const collectionName = origin?.collection.name || profile?.displayName || null;
  const image = resolveImage(token.metadata?.image, { width: 640 });

  const date = (seconds: number) => format.date(seconds * 1000, { day: "numeric", month: "short", year: "numeric" });
  const dateTime = (seconds: number) => format.dateTime(seconds * 1000, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

  const pop = family === "pop" || (!family && tokenKind(token) === "pop");
  const ipType = IP_TYPE_CONFIG.find((c) => c.label === token.metadata?.ipType || c.apiValue === token.metadata?.ipType);
  const kind: { label: string; icon: LucideIcon | null; color: string } | null = archived
    ? { label: t("Archived"), icon: Archive, color: "text-muted-foreground" }
    : pop
      ? { label: token.service === "certificate-emission" ? t("Certificate") : t("Credential"), icon: Award, color: "text-brand-purple" }
      : family && KIND[family]
        ? { label: t(KIND[family]!.label), icon: KIND[family]!.icon, color: "text-brand-purple" }
        : ipType
          ? { label: t(ipType.label), icon: ipType.icon as LucideIcon, color: ipType.colorClass }
          : null;

  const rows: Row[] = [];
  if (origin && family !== "external" && origin.creator && !own) {
    rows.push({ label: t(BY[family as Exclude<AssetFamily, "external">]), value: <AccountName address={origin.creator} link /> });
  }
  if (origin?.createdAt) rows.push({ label: pop ? t("Issued") : t("Created"), value: date(origin.createdAt) });
  if (family === "ticket" && origin?.window?.start) rows.push({ label: t("Event"), value: dateTime(origin.window.start) });
  if (family === "ticket" && origin?.window?.end) {
    const { start, end } = origin.window;
    const sameDay = start !== null && date(start) === date(end);
    rows.push({ label: t("Ends"), value: sameDay ? format.dateTime(end * 1000, { hour: "numeric", minute: "2-digit" }) : dateTime(end) });
  }
  if (family === "membership" && origin?.window?.end) rows.push({ label: t("Valid until"), value: date(origin.window.end) });
  if (origin?.license?.expiresAt) rows.push({ label: t("Expires"), value: date(origin.license.expiresAt) });
  if (quantity > 1) rows.push({ label: t("Quantity"), value: format.number(quantity) });
  if (listing?.price.formatted) {
    rows.push({
      label: t("Listed for"),
      value: (
        <span className="inline-flex items-center gap-1.5">
          <CurrencyIcon symbol={listing.price.currency} size={14} />
          {formatDisplayPrice(`${listing.price.formatted} ${listing.price.currency ?? ""}`.trim(), locale)}
        </span>
      ),
    });
  }
  rows.push({ label: t("License"), value: licenseType ?? (terms.length ? terms.join(", ") : t("No license terms set")) });
  for (const a of details.slice(0, DETAILS_SHOWN)) rows.push({ label: a.trait_type!, value: String(a.value) });
  if (gated.status === "unlocked") {
    rows.push({
      label: t("Holder content"),
      value: (
        <a href={gated.content.url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-1 text-brand-purple underline-offset-4 focus-visible:underline">
          <span className="truncate">{gated.content.title || profile?.gatedContentTitle || t("Open")}</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
        </a>
      ),
    });
  }

  const canSend = !archived && !soulbound && !!actions;
  const canSell = !archived && !soulbound && !listing && !!actions;
  const canCancel = !archived && !!listing && !!actions;

  const share = async () => {
    const result = await shareOrCopy(name, typeof window === "undefined" ? href : `${window.location.origin}${href}`);
    if (result === "copied") {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border/60 bg-card">
      <div className="flex items-start gap-3 p-3 sm:block sm:p-0">
        <Link
          href={href}
          aria-label={name}
          className="relative block aspect-square w-24 shrink-0 overflow-hidden rounded-xl bg-foreground/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:w-full sm:rounded-none"
        >
          <AnimatedTokenMedia
            image={image}
            animationUrl={token.metadata?.animationUrl ?? null}
            live={isLivingRenderCollection(chain, token.contractAddress)}
            alt={name}
            mode="fill"
            sizes="(max-width: 640px) 96px, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
            className="object-cover"
            fallback={<div className="absolute inset-0 bg-muted" />}
          />
          {indexing && (
            <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-black/50 py-1 text-2xs text-white/80 backdrop-blur-sm">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
              {t("Indexing…")}
            </span>
          )}
        </Link>

        <header className="flex min-w-0 flex-1 items-start gap-2 sm:px-4 sm:pt-4">
          <div className="min-w-0 flex-1">
            {kind && (
              <p className={cn("flex items-center gap-1.5 text-xs font-semibold", kind.color)}>
                {kind.icon && <kind.icon className="h-3.5 w-3.5 shrink-0" aria-hidden />}
                {kind.label}
              </p>
            )}
            <h3 className="mt-1 line-clamp-2 text-base font-bold leading-snug">
              <Link href={href} className="underline-offset-4 focus-visible:underline">
                {name}
              </Link>
            </h3>
            {collectionName && (
              <Link
                href={buildCollectionHref(chain, token.contractAddress)}
                className="mt-0.5 block truncate text-sm text-muted-foreground underline-offset-4 focus-visible:underline"
              >
                {collectionName}
              </Link>
            )}
          </div>
          {!archived && (
            <button
              type="button"
              aria-label={copied ? t("Link copied") : t("Share")}
              onClick={() => void share()}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {copied ? <Check className="h-4 w-4" aria-hidden /> : <Share2 className="h-4 w-4" aria-hidden />}
            </button>
          )}
        </header>
      </div>

      <div className="flex flex-1 flex-col px-3 pb-3 sm:px-4 sm:pb-4">
        <dl className="mt-1 space-y-2 border-t border-border/60 pt-3 text-sm sm:mt-3">
          {rows.map((row) => (
            <div key={row.label} className="flex min-w-0 items-baseline justify-between gap-4">
              <dt className="shrink-0 text-muted-foreground">{row.label}</dt>
              <dd className="min-w-0 truncate text-right font-medium">{row.value}</dd>
            </div>
          ))}
        </dl>

        {licenseType && terms.length > 0 && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{terms.join(", ")}</p>}

        {details.length > DETAILS_SHOWN && (
          <Link href={href} className="mt-2 w-fit text-xs font-semibold text-brand-purple underline-offset-4 focus-visible:underline">
            {t("+{count} more", { count: details.length - DETAILS_SHOWN })}
          </Link>
        )}

        {soulbound && !archived && (
          <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Fingerprint className="h-3.5 w-3.5 shrink-0 text-brand-purple" aria-hidden />
            {t("Bound to this account. It can't be sent or sold.")}
          </p>
        )}

        {(canSell || canCancel || canSend) && (
          <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
            {canSell && (
              <ActionButton ring small icon={<Tag className="h-4 w-4" aria-hidden />} className={CARD_MAIN_BUTTON} onClick={() => actions!.list(token)}>
                {t("Sell")}
              </ActionButton>
            )}
            {canCancel && (
              <ActionButton small icon={<XCircle className="h-4 w-4" aria-hidden />} className={CARD_MAIN_BUTTON} onClick={() => actions!.cancel(token)}>
                {t("Cancel listing")}
              </ActionButton>
            )}
            {canSend && (
              <ActionButton small icon={<Send className="h-4 w-4" aria-hidden />} className={CARD_MAIN_BUTTON} onClick={() => actions!.transfer(token)}>
                {t("Send")}
              </ActionButton>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export function PortfolioAssetEntrySkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-card">
      <div className="flex gap-3 p-3 sm:block sm:p-0">
        <div className="aspect-square w-24 shrink-0 animate-pulse rounded-xl bg-foreground/[0.05] sm:w-full sm:rounded-none" />
        <div className="flex-1 space-y-2 sm:px-4 sm:pt-4">
          <div className="h-3 w-20 animate-pulse rounded bg-muted" />
          <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
        </div>
      </div>
      <div className="space-y-2 px-3 pb-4 pt-3 sm:px-4">
        <div className="h-4 w-full animate-pulse rounded bg-muted" />
        <div className="h-4 w-full animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}
