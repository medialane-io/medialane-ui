"use client";

import { useState, type ReactNode } from "react";
import type { ApiToken, Chain } from "@medialane/sdk";
import { assetHref as buildAssetHref, collectionHref as buildCollectionHref } from "@medialane/sdk";
import type { AssetFamily, AssetOrigin } from "@medialane/sdk/starknet";
import { Archive, ArrowRightLeft, ArrowUpRight, Ban, Check, Fingerprint, GitBranch, Globe, Loader2, Share2, Tag, XCircle } from "lucide-react";
import Link from "./link.js";
import { ActionButton } from "./action-button.js";
import { AnimatedTokenMedia } from "./animated-token-media.js";
import { AccountName } from "./asset-origin-line.js";
import { CurrencyIcon } from "./currency-icon.js";
import { IP_TYPE_CONFIG } from "./ip-type-badge.js";
import { PopBurnButton } from "./pop-burn-button.js";
import type { PortfolioAssetActions } from "./marketplace/portfolio-actions.js";
import { LICENSE_TYPES } from "../data/ip.js";
import { isLivingRenderCollection } from "../data/living-render-collections.js";
import { assetAttributes } from "../utils/asset-attributes.js";
import { formatDisplayPrice } from "../utils/format.js";
import { isExpired } from "../utils/time.js";
import { cn } from "../utils/cn.js";
import { useCollectionProfile } from "../utils/use-profiles.js";
import { useGatedContent } from "../utils/use-gated-content.js";
import { isSameAddress } from "../utils/same-address.js";
import { isSoulbound, tokenKind } from "../utils/token-kind.js";
import { licenseSummary } from "../utils/license-summary.js";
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

/** The kinds the chain tells apart beyond the asset's own type. */
const KIND: Partial<Record<AssetFamily, string>> = {
  edition: msg("Edition"),
  ticket: msg("Ticket"),
  membership: msg("Membership"),
  license: msg("License"),
};

/** Kinds that are services of their own: they are not remixed as a work. */
const NOT_REMIXED = new Set<AssetFamily>(["edition", "ticket", "membership", "license", "pop"]);

const DETAILS_SHOWN = 3;

/** A creator named in the metadata is the minter's own claim; who made the asset comes from the chain. */
const UNTRUSTED_TRAITS = new Set(["creator", "creator address", "author address", "minter"]);
const ADDRESS = /^0x[0-9a-fA-F]{30,64}$/;

interface Row {
  label: string;
  value: ReactNode;
}

type Term = { label: string; state: "yes" | "no" | "place" };

/** What the license lets others do, read from the asset's license traits. */
function licenseTerms(attributes: { trait_type?: string; value?: unknown }[]): Term[] {
  const get = (key: string) => {
    const value = attributes.find((a) => a.trait_type?.toLowerCase() === key)?.value;
    return value === undefined || value === null || value === "" ? null : String(value);
  };
  const commercial = get("commercial use")?.toLowerCase();
  const derivatives = get("derivatives")?.toLowerCase();
  const ai = (get("ai policy") ?? get("ai & data mining"))?.toLowerCase();
  const territory = get("territory");
  const terms: Term[] = [];
  if (commercial) terms.push(commercial === "yes" ? { label: msg("Commercial use"), state: "yes" } : { label: msg("No commercial use"), state: "no" });
  if (derivatives) {
    terms.push(
      derivatives === "not allowed"
        ? { label: msg("No remixing"), state: "no" }
        : { label: derivatives === "share-alike" ? msg("Remix with same license") : msg("Remixing"), state: "yes" },
    );
  }
  if (ai) {
    terms.push(
      ai.includes("not")
        ? { label: msg("No AI training"), state: "no" }
        : { label: ai.includes("only") ? msg("AI training only") : msg("AI training"), state: "yes" },
    );
  }
  if (territory) terms.push({ label: territory, state: "place" });
  return terms;
}

const TERM_ICON = { yes: Check, no: Ban, place: Globe } as const;

export interface PortfolioAssetEntryProps {
  token: ApiToken;
  /** The account whose portfolio this is. */
  holder: string;
  /** What the chain says the asset is and who made it; null while unknown. */
  origin: AssetOrigin | null;
  actions?: Pick<PortfolioAssetActions, "list" | "transfer" | "cancel" | "archive">;
}

const BUTTON = "flex-1 min-w-0 px-2";

/**
 * An owned asset as a card: the square media beside what is known about it — its type, collection, who made it and when,
 * its dates, details and rights — with what the owner can do across the bottom. On phones the media is a thumbnail beside the name.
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
  const pop = family === "pop" || (!family && tokenKind(token) === "pop");
  const soulbound = origin?.soulbound ?? isSoulbound(token);
  const own = isSameAddress(origin?.creator, holder);
  const erc1155 = token.standard === "ERC1155";
  const sale = archived
    ? undefined
    : token.activeOrders?.find(
        (o) => (o.offer.itemType === "ERC721" || o.offer.itemType === "ERC1155") && !isExpired(o.endTime) && (!erc1155 || isSameAddress(o.offerer, holder)),
      );
  const { attributes, isDisplayAttr } = assetAttributes(token.metadata?.attributes);
  const details = attributes.filter(
    (a) => isDisplayAttr(a) && a.trait_type && !UNTRUSTED_TRAITS.has(a.trait_type.toLowerCase()) && a.value !== undefined && a.value !== "" && !ADDRESS.test(String(a.value)),
  );
  const licenseType = token.metadata?.licenseType || attributes.find((a) => a.trait_type === "License")?.value || null;
  const named = LICENSE_TYPES.find((l) => l.value === licenseType && l.value !== "Custom");
  const rights = named ? t(named.description) : (licenseType && licenseType !== "Custom" ? licenseType : null) ?? licenseSummary(attributes) ?? t("No license terms set");
  const terms = licenseTerms(attributes);
  const quantity = erc1155 ? Number(token.balances?.find((b) => isSameAddress(b.owner, holder))?.amount ?? 0) : 0;
  const collectionName = origin?.collection.name || profile?.displayName || null;
  const collectionImage = resolveImage(profile?.image ?? undefined, { width: 64 });
  const image = resolveImage(token.metadata?.image, { width: 640 });

  const date = (seconds: number) => format.date(seconds * 1000, { day: "numeric", month: "short", year: "numeric" });
  const dateTime = (seconds: number) => format.dateTime(seconds * 1000, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

  const ipType = IP_TYPE_CONFIG.find((c) => c.label === token.metadata?.ipType || c.apiValue === token.metadata?.ipType);
  const type = pop
    ? token.service === "certificate-emission" ? t("Certificate") : t("Credential")
    : family && KIND[family]
      ? t(KIND[family]!)
      : ipType
        ? t(ipType.label)
        : null;

  const rows: Row[] = [];
  if (type) rows.push({ label: t("Type"), value: type });
  if (collectionName) {
    rows.push({
      label: t("Collection"),
      value: (
        <Link
          href={buildCollectionHref(chain, token.contractAddress)}
          className="inline-flex max-w-full items-center gap-1.5 align-bottom underline-offset-4 focus-visible:underline"
        >
          {collectionImage && <img src={collectionImage} alt="" className="h-4 w-4 shrink-0 rounded object-cover" />}
          <span className="truncate">{collectionName}</span>
        </Link>
      ),
    });
  }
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
  for (const a of details.slice(0, DETAILS_SHOWN)) rows.push({ label: a.trait_type!, value: String(a.value) });
  if (gated.status === "unlocked") {
    rows.push({
      label: t("Holder content"),
      value: (
        <a href={gated.content.url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-1 align-bottom text-brand-purple underline-offset-4 focus-visible:underline">
          <span className="truncate">{gated.content.title || profile?.gatedContentTitle || t("Open")}</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
        </a>
      ),
    });
  }

  const owner = !archived && !!actions;
  const tradable = owner && !soulbound;
  const canSell = tradable && !sale;
  const canRemix = owner && !pop && !(family && NOT_REMIXED.has(family)) && tokenKind(token) === "standard";
  const canArchive = tradable && !!actions?.archive && token.standard === "ERC721";
  const canRemove = owner && pop;

  const share = async () => {
    const result = await shareOrCopy(name, typeof window === "undefined" ? href : `${window.location.origin}${href}`);
    if (result === "copied") {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border/60 bg-card">
      <div className="grid flex-1 grid-cols-[6rem_minmax(0,1fr)] gap-x-3 p-3 sm:grid-cols-2 sm:grid-rows-[auto_1fr] sm:gap-x-0 sm:p-0">
        <Link
          href={href}
          aria-label={name}
          className="relative block aspect-square w-24 self-start overflow-hidden rounded-xl bg-foreground/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:row-span-2 sm:w-full sm:rounded-none"
        >
          <AnimatedTokenMedia
            image={image}
            animationUrl={token.metadata?.animationUrl ?? null}
            live={isLivingRenderCollection(chain, token.contractAddress)}
            alt={name}
            mode="fill"
            sizes="(max-width: 640px) 96px, (max-width: 1024px) 50vw, 25vw"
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

        <header className="flex min-w-0 items-start gap-2 sm:px-5 sm:pt-5">
          <div className="min-w-0 flex-1">
            {archived && (
              <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <Archive className="h-3.5 w-3.5 shrink-0" aria-hidden />
                {t("Archived")}
              </p>
            )}
            <h3 className="line-clamp-2 text-lg font-bold leading-snug">
              <Link href={href} className="underline-offset-4 focus-visible:underline">
                {name}
              </Link>
            </h3>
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

        <div className="col-span-2 min-w-0 pt-3 sm:col-span-1 sm:col-start-2 sm:px-5 sm:pb-5">
          {rows.length > 0 && (
            <dl className="space-y-2 text-sm">
              {rows.map((row) => (
                <div key={row.label} className="flex min-w-0 items-baseline justify-between gap-4">
                  <dt className="shrink-0 text-muted-foreground">{row.label}</dt>
                  <dd className="min-w-0 truncate text-right font-medium">{row.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {details.length > DETAILS_SHOWN && (
            <Link href={href} className="mt-2 block w-fit text-xs font-semibold text-brand-purple underline-offset-4 focus-visible:underline">
              {t("+{count} more", { count: details.length - DETAILS_SHOWN })}
            </Link>
          )}

          <section data-rights className="mt-4 border-t border-border/60 pt-4">
            <h4 className="text-sm text-muted-foreground">{t("Rights")}</h4>
            <p className="mt-1 text-sm font-medium leading-snug">{rights}</p>
            {terms.length > 0 && (
              <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                {terms.map((term) => {
                  const Icon = TERM_ICON[term.state];
                  return (
                    <li key={term.label} data-term={term.state} className={cn("flex min-w-0 items-start gap-1.5 leading-4", term.state === "no" ? "text-muted-foreground" : "text-foreground")}>
                      <Icon className={cn("h-3.5 w-3.5 shrink-0", term.state === "no" && "opacity-70")} aria-hidden />
                      <span className="min-w-0 break-words">{term.state === "place" ? term.label : t(term.label)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {soulbound && !archived && (
            <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Fingerprint className="h-3.5 w-3.5 shrink-0 text-brand-purple" aria-hidden />
              {t("Bound to this account. It can't be sent or sold.")}
            </p>
          )}
        </div>
      </div>

      {owner && (
        <footer className="space-y-3 border-t border-border/60 p-3 sm:px-5 sm:py-4">
          {sale?.price.formatted && (
            <div data-sale className="flex items-center justify-between gap-3">
              <p className="min-w-0 text-sm">
                <span className="text-muted-foreground">{t("For sale")}</span>
                <span className="ml-2 inline-flex items-center gap-1.5 align-bottom font-semibold">
                  <CurrencyIcon symbol={sale.price.currency} size={14} />
                  {formatDisplayPrice(`${sale.price.formatted} ${sale.price.currency ?? ""}`.trim(), locale)}
                </span>
              </p>
              <ActionButton small icon={<XCircle className="h-4 w-4" aria-hidden />} className="shrink-0" onClick={() => actions!.cancel(token, sale)}>
                {t("Stop selling")}
              </ActionButton>
            </div>
          )}
          {(canSell || tradable || canRemix || canArchive || canRemove) && (
            <div className="grid grid-cols-2 gap-2 sm:flex">
              {canSell && (
                <ActionButton ring small icon={<Tag className="h-4 w-4" aria-hidden />} className={BUTTON} onClick={() => actions!.list(token)}>
                  {t("Sell")}
                </ActionButton>
              )}
              {tradable && (
                <ActionButton small icon={<ArrowRightLeft className="h-4 w-4" aria-hidden />} className={BUTTON} onClick={() => actions!.transfer(token)}>
                  {t("Transfer")}
                </ActionButton>
              )}
              {canRemix && (
                <ActionButton small asChild className={BUTTON}>
                  <Link href={`/create/remix/${token.contractAddress}/${token.tokenId}`}>
                    <GitBranch className="h-4 w-4" aria-hidden />
                    {t("Remix")}
                  </Link>
                </ActionButton>
              )}
              {canArchive && (
                <ActionButton small icon={<Archive className="h-4 w-4" aria-hidden />} className={BUTTON} onClick={() => actions!.archive!(token)}>
                  {t("Archive")}
                </ActionButton>
              )}
              {canRemove && <PopBurnButton collectionAddress={token.contractAddress} tokenId={token.tokenId} />}
            </div>
          )}
        </footer>
      )}
    </article>
  );
}

export function PortfolioAssetEntrySkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-card">
      <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-x-3 p-3 sm:grid-cols-2 sm:gap-x-0 sm:p-0">
        <div className="aspect-square w-24 animate-pulse rounded-xl bg-foreground/[0.05] sm:w-full sm:rounded-none" />
        <div className="space-y-3 sm:p-5">
          <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
          <div className="h-4 w-full animate-pulse rounded bg-muted" />
          <div className="h-4 w-full animate-pulse rounded bg-muted" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
        </div>
      </div>
      <div className="flex gap-2 border-t border-border/60 p-3 sm:px-5 sm:py-4">
        <div className="h-10 flex-1 animate-pulse rounded-xl bg-muted" />
        <div className="h-10 flex-1 animate-pulse rounded-xl bg-muted" />
      </div>
    </div>
  );
}
