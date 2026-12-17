"use client";

import { useState, type ReactNode } from "react";
import type { ApiToken, Chain } from "@medialane/sdk";
import { assetHref as buildAssetHref, collectionHref as buildCollectionHref } from "@medialane/sdk";
import type { AssetFamily, AssetOrigin } from "@medialane/sdk/starknet";
import {
  Archive, ArrowRight, ArrowUpRight, Award, Check, Fingerprint, Handshake, Layers, Loader2, Send, Share2, Tag, Ticket, Unlock, Users, XCircle,
  type LucideIcon,
} from "lucide-react";
import Link from "./link.js";
import Image from "./image.js";
import { ActionButton } from "./action-button.js";
import { AnimatedTokenMedia } from "./animated-token-media.js";
import { AccountName } from "./asset-origin-line.js";
import { licensePills } from "./asset-license-summary.js";
import { CurrencyIcon } from "./currency-icon.js";
import { IpTypeBadge } from "./ip-type-badge.js";
import { Panel, Pill } from "./panel.js";
import { CARD_ICON_BUTTON, CARD_MAIN_BUTTON } from "./card-classes.js";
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

const ATTRIBUTES_SHOWN = 6;

/** A creator named in the metadata is the minter's own claim; who made the asset comes from the chain. */
const UNTRUSTED_TRAITS = new Set(["creator", "creator address", "author address", "minter"]);
const ADDRESS = /^0x[0-9a-fA-F]{30,64}$/;

/** The brand pill the asset page uses for an asset's type. */
const KIND_PILL = "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold";

interface Fact {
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
  /** The only asset: media beside the details on wide screens, as on the asset page. */
  featured?: boolean;
}

/** An owned asset: square media, what it is, its facts, collection, license, details, holder content and what the owner can do with it. */
export function PortfolioAssetEntry({ token, holder, origin, actions, featured = false }: PortfolioAssetEntryProps) {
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
  const description = token.metadata?.description?.trim() || null;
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
  const pills = licensePills(attributes);
  const licenseType = token.metadata?.licenseType || null;
  const quantity = token.standard === "ERC1155" ? Number(token.balances?.find((b) => isSameAddress(b.owner, holder))?.amount ?? 0) : 0;
  const ipType = token.metadata?.ipType && token.metadata.ipType.toLowerCase() !== "other" ? token.metadata.ipType : null;
  const collectionName = origin?.collection.name || profile?.displayName || null;
  const collectionImage = resolveImage(profile?.image, { width: 96 });
  const image = resolveImage(token.metadata?.image, { width: featured ? 1080 : 720 });

  const date = (seconds: number) => format.date(seconds * 1000, { day: "numeric", month: "short", year: "numeric" });
  const dateTime = (seconds: number) => format.dateTime(seconds * 1000, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

  const pop = family === "pop" || (!family && tokenKind(token) === "pop");
  const kind = pop
    ? { label: token.service === "certificate-emission" ? t("Certificate") : t("Credential"), icon: Award }
    : family && KIND[family]
      ? { label: t(KIND[family]!.label), icon: KIND[family]!.icon }
      : null;

  const facts: Fact[] = [];
  if (origin && family !== "external" && origin.creator && !own) {
    facts.push({ label: t(BY[family as Exclude<AssetFamily, "external">]), value: <AccountName address={origin.creator} link /> });
  }
  if (origin?.createdAt) facts.push({ label: t("Created"), value: date(origin.createdAt) });
  if (family === "ticket" && origin?.window?.start) facts.push({ label: t("Event"), value: dateTime(origin.window.start) });
  if (family === "ticket" && origin?.window?.end) {
    const { start, end } = origin.window;
    const sameDay = start !== null && date(start) === date(end);
    facts.push({ label: t("Ends"), value: sameDay ? format.dateTime(end * 1000, { hour: "numeric", minute: "2-digit" }) : dateTime(end) });
  }
  if (family === "membership" && origin?.window?.end) facts.push({ label: t("Valid until"), value: date(origin.window.end) });
  if (origin?.license?.expiresAt) facts.push({ label: t("Expires"), value: date(origin.license.expiresAt) });
  if (quantity > 1) facts.push({ label: t("Quantity"), value: format.number(quantity) });
  if (listing?.price.formatted) {
    facts.push({
      label: t("Listed for"),
      value: (
        <span className="inline-flex items-center gap-1.5">
          <CurrencyIcon symbol={listing.price.currency} size={14} />
          <span className="tabular-nums">{formatDisplayPrice(`${listing.price.formatted} ${listing.price.currency ?? ""}`.trim(), locale)}</span>
        </span>
      ),
    });
  }

  const canSend = !archived && !soulbound && !!actions;
  const canSell = !archived && !soulbound && !listing && !!actions;
  const canCancel = !archived && !!listing && !!actions;
  const shareOnly = !canSend && !canSell && !canCancel;
  const mainButton = featured ? undefined : CARD_MAIN_BUTTON;
  const shareIcon = copied ? <Check className="h-4 w-4" aria-hidden /> : <Share2 className="h-4 w-4" aria-hidden />;

  const share = async () => {
    const result = await shareOrCopy(name, typeof window === "undefined" ? href : `${window.location.origin}${href}`);
    if (result === "copied") {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <article
      className={cn(
        "flex min-w-0 flex-col",
        featured ? "gap-6 md:grid md:grid-cols-2 md:items-start md:gap-10" : "overflow-hidden rounded-2xl border border-border/60 bg-card",
      )}
    >
      <Link
        href={href}
        aria-label={name}
        className={cn(
          "relative block aspect-square w-full shrink-0 overflow-hidden bg-foreground/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
          featured && "rounded-2xl",
        )}
      >
        <AnimatedTokenMedia
          image={image}
          animationUrl={token.metadata?.animationUrl ?? null}
          live={isLivingRenderCollection(chain, token.contractAddress)}
          alt={name}
          mode="fill"
          sizes={featured ? "(max-width: 768px) 100vw, 50vw" : "(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"}
          className="object-cover"
          fallback={<div className="absolute inset-0 bg-muted" />}
        />
        {archived && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/30 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">
            <Archive className="h-3 w-3" aria-hidden />
            {t("Archived")}
          </span>
        )}
        {indexing && (
          <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-black/50 py-1.5 text-2xs text-white/80 backdrop-blur-sm">
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
            {t("Indexing…")}
          </span>
        )}
      </Link>

      <div className={cn("flex min-w-0 flex-1 flex-col gap-5", !featured && "p-4 sm:p-5")}>
        <header className="min-w-0 space-y-3">
          {(kind || ipType || (soulbound && !archived)) && (
            <div className="flex flex-wrap items-center gap-2">
              {kind ? (
                <span className={cn(KIND_PILL, "bg-brand-blue text-white")}>
                  <kind.icon className="h-3 w-3" aria-hidden />
                  {kind.label}
                </span>
              ) : ipType ? (
                <IpTypeBadge ipType={ipType} showLabel />
              ) : null}
              {soulbound && !archived && (
                <span className={cn(KIND_PILL, "bg-brand-purple/10 text-brand-purple")}>
                  <Fingerprint className="h-3 w-3" aria-hidden />
                  {t("Soulbound")}
                </span>
              )}
            </div>
          )}
          <div>
            <h3 className={cn("font-bold leading-tight", featured ? "font-display text-3xl sm:text-4xl" : "line-clamp-2 text-lg")}>
              <Link href={href} className="underline-offset-4 focus-visible:underline">
                {name}
              </Link>
            </h3>
            {description && (
              <p className={cn("mt-1.5 leading-relaxed text-muted-foreground", featured ? "line-clamp-4 text-base" : "line-clamp-2 text-sm")}>{description}</p>
            )}
          </div>
        </header>

        {facts.length > 0 && (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
            {facts.map((fact) => (
              <div key={fact.label} className="min-w-0">
                <dt className="text-xs text-muted-foreground">{fact.label}</dt>
                <dd className="mt-0.5 truncate text-sm font-semibold">{fact.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {collectionName && (
          <Link
            href={buildCollectionHref(chain, token.contractAddress)}
            className="panel flex min-w-0 items-center gap-3 p-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-muted">
              {collectionImage ? (
                <Image src={collectionImage} alt="" fill sizes="40px" className="object-cover" unoptimized />
              ) : (
                <Layers className="absolute inset-0 m-auto h-4 w-4 text-muted-foreground" aria-hidden />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-muted-foreground">{t("Collection")}</span>
              <span className="block truncate text-sm font-semibold">{collectionName}</span>
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-background/40 text-muted-foreground">
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </span>
          </Link>
        )}

        <Panel className="space-y-2.5 p-3.5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="shrink-0 text-xs text-muted-foreground">{t("License")}</p>
            {(licenseType || pills.length === 0) && <p className="truncate text-sm font-semibold">{licenseType ?? t("No license terms set")}</p>}
          </div>
          {pills.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {pills.map((pill) => (
                <Pill key={pill.label} className="text-foreground/80">
                  {pill.icon}
                  {t(pill.label)}
                </Pill>
              ))}
            </div>
          )}
        </Panel>

        {details.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">{t("Details")}</p>
            <ul className="flex flex-wrap gap-1.5">
              {details.slice(0, ATTRIBUTES_SHOWN).map((a) => (
                <li key={a.trait_type} className="max-w-full truncate rounded-full bg-muted/60 px-3 py-1 text-xs">
                  <span className="text-muted-foreground">{a.trait_type}</span> <span className="font-semibold">{String(a.value)}</span>
                </li>
              ))}
              {details.length > ATTRIBUTES_SHOWN && (
                <li>
                  <Link href={href} className="inline-block rounded-full px-3 py-1 text-xs font-semibold text-primary">
                    {t("+{count} more", { count: details.length - ATTRIBUTES_SHOWN })}
                  </Link>
                </li>
              )}
            </ul>
          </div>
        )}

        {gated.status === "unlocked" && (
          <Panel tone="blue" className="p-0">
            <a
              href={gated.content.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-2xl p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-blue text-white">
                <Unlock className="h-4 w-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-muted-foreground">{t("Holder content")}</span>
                <span className="block truncate text-sm font-semibold">{gated.content.title || profile?.gatedContentTitle || t("Open")}</span>
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-brand-blue" aria-hidden />
            </a>
          </Panel>
        )}

        {soulbound && !archived && <p className="text-xs text-muted-foreground">{t("Bound to this account. It can't be sent or sold.")}</p>}

        {!archived && (
          <div className="mt-auto flex items-center gap-1.5">
            {canSell && (
              <ActionButton ring small icon={<Tag className="h-4 w-4" aria-hidden />} className={mainButton} onClick={() => actions!.list(token)}>
                {t("Sell")}
              </ActionButton>
            )}
            {canCancel && (
              <ActionButton small icon={<XCircle className="h-4 w-4" aria-hidden />} className={mainButton} onClick={() => actions!.cancel(token)}>
                {t("Cancel listing")}
              </ActionButton>
            )}
            {canSend && (
              <ActionButton small icon={<Send className="h-4 w-4" aria-hidden />} className={mainButton} onClick={() => actions!.transfer(token)}>
                {t("Send")}
              </ActionButton>
            )}
            {shareOnly ? (
              <ActionButton small icon={shareIcon} className={mainButton} onClick={() => void share()}>
                {copied ? t("Link copied") : t("Share")}
              </ActionButton>
            ) : (
              <ActionButton small className={CARD_ICON_BUTTON} aria-label={copied ? t("Link copied") : t("Share")} onClick={() => void share()}>
                {shareIcon}
              </ActionButton>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export function PortfolioAssetEntrySkeleton({ featured = false }: { featured?: boolean }) {
  return (
    <div className={cn("flex flex-col", featured ? "gap-6 md:grid md:grid-cols-2 md:gap-10" : "overflow-hidden rounded-2xl border border-border/60 bg-card")}>
      <div className={cn("aspect-square w-full animate-pulse bg-foreground/[0.05]", featured && "rounded-2xl")} />
      <div className={cn("space-y-3", !featured && "p-5")}>
        <div className="h-6 w-24 animate-pulse rounded-full bg-muted" />
        <div className="h-7 w-2/3 animate-pulse rounded bg-muted" />
        <div className="h-4 w-full animate-pulse rounded bg-muted" />
        <div className="h-16 w-full animate-pulse rounded-2xl bg-muted" />
      </div>
    </div>
  );
}
