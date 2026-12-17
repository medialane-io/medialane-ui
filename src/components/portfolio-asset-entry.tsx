"use client";

import { useState, type ReactNode } from "react";
import type { ApiToken, Chain } from "@medialane/sdk";
import { assetHref as buildAssetHref, collectionHref as buildCollectionHref } from "@medialane/sdk";
import type { AssetFamily, AssetOrigin } from "@medialane/sdk/starknet";
import { ArrowUpRight, Send, Share2, Tag, Unlock, XCircle } from "lucide-react";
import Link from "./link.js";
import { Button } from "./button.js";
import { AnimatedTokenMedia } from "./animated-token-media.js";
import { AccountName } from "./asset-origin-line.js";
import { licensePills } from "./asset-license-summary.js";
import { Pill } from "./panel.js";
import type { PortfolioAssetActions } from "./marketplace/portfolio-actions.js";
import { isLivingRenderCollection } from "../data/living-render-collections.js";
import { assetAttributes } from "../utils/asset-attributes.js";
import { formatDisplayPrice } from "../utils/format.js";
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

const KIND: Partial<Record<AssetFamily, string>> = {
  edition: msg("Edition"),
  ticket: msg("Ticket"),
  membership: msg("Membership"),
  license: msg("License"),
};

const ATTRIBUTES_SHOWN = 6;

/** A creator named in the metadata is the minter's own claim; who made the asset comes from the chain. */
const UNTRUSTED_TRAITS = new Set(["creator", "creator address", "author address", "minter"]);
const ADDRESS = /^0x[0-9a-fA-F]{30,64}$/;

/** Owner actions: neutral and readable in both themes. */
const ACTION = "bg-muted text-foreground";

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
}

/** An owned asset with what is known about it, its license, holder content and what the owner can do with it. */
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

  const image = resolveImage(token.metadata?.image, { width: 800 });
  const backdrop = resolveImage(token.metadata?.image, { width: 64 });

  const date = (seconds: number) => format.date(seconds * 1000, { day: "numeric", month: "short", year: "numeric" });
  const dateTime = (seconds: number) => format.dateTime(seconds * 1000, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

  const kind = archived
    ? t("Archived")
    : family === "pop" || (!family && tokenKind(token) === "pop")
      ? token.service === "certificate-emission" ? t("Certificate") : t("Credential")
      : family && KIND[family]
        ? t(KIND[family]!)
        : token.metadata?.ipType && token.metadata.ipType.toLowerCase() !== "other"
          ? token.metadata.ipType
          : null;

  const facts: Fact[] = [];
  if (origin && family !== "external" && origin.creator && !own) {
    facts.push({ label: t(BY[family as Exclude<AssetFamily, "external">]), value: <AccountName address={origin.creator} link /> });
  }
  if (own && origin?.createdAt) facts.push({ label: t("Created"), value: date(origin.createdAt) });
  if (!own && origin?.createdAt) facts.push({ label: t("Created"), value: date(origin.createdAt) });
  if (family === "ticket" && origin?.window?.start) facts.push({ label: t("Event"), value: dateTime(origin.window.start) });
  if (family === "ticket" && origin?.window?.end) {
    const { start, end } = origin.window;
    const sameDay = start !== null && date(start) === date(end);
    facts.push({ label: t("Ends"), value: sameDay ? format.dateTime(end * 1000, { hour: "numeric", minute: "2-digit" }) : dateTime(end) });
  }
  if (family === "membership" && origin?.window?.end) facts.push({ label: t("Valid until"), value: date(origin.window.end) });
  if (origin?.license?.expiresAt) facts.push({ label: t("Expires"), value: date(origin.license.expiresAt) });
  if (quantity > 1) facts.push({ label: t("Quantity"), value: format.number(quantity) });
  if (listing?.price.formatted) facts.push({ label: t("Listed for"), value: formatDisplayPrice(`${listing.price.formatted} ${listing.price.currency ?? ""}`.trim(), locale) });
  if (origin?.collection.name || profile) {
    facts.push({
      label: t("Collection"),
      value: (
        <Link href={buildCollectionHref(chain, token.contractAddress)} className="underline-offset-4 focus-visible:underline">
          {origin?.collection.name || t("View collection")}
        </Link>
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
    <article className="flex min-w-0 flex-col overflow-hidden rounded-3xl bg-card ring-1 ring-border/60 md:flex-row">
      <Link
        href={href}
        aria-label={name}
        className="relative block aspect-square w-full shrink-0 overflow-hidden bg-foreground/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring md:aspect-auto md:min-h-[18rem] md:w-2/5"
      >
        {backdrop && <div aria-hidden className="absolute inset-0 scale-110 bg-cover bg-center opacity-40 blur-2xl" style={{ backgroundImage: `url("${backdrop}")` }} />}
        <AnimatedTokenMedia
          image={image}
          animationUrl={token.metadata?.animationUrl ?? null}
          live={isLivingRenderCollection(chain, token.contractAddress)}
          alt={name}
          mode="fill"
          sizes="(max-width: 768px) 100vw, 40vw"
          className="object-contain"
          fallback={<div className="absolute inset-0 bg-muted" />}
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-5 p-5 sm:p-6">
        <header className="min-w-0">
          {(kind || indexing) && (
            <p className="text-sm text-muted-foreground">
              {kind}
              {kind && indexing ? " · " : ""}
              {indexing ? t("Indexing…") : ""}
            </p>
          )}
          <h3 className="mt-1 font-display text-2xl font-semibold leading-tight">
            <Link href={href} className="underline-offset-4 focus-visible:underline">
              {name}
            </Link>
          </h3>
          {description && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{description}</p>}
        </header>

        {facts.length > 0 && (
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
            {facts.map((fact) => (
              <div key={fact.label} className="min-w-0">
                <dt className="text-xs text-muted-foreground">{fact.label}</dt>
                <dd className="mt-0.5 truncate font-medium">{fact.value}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="space-y-2">
          <p className="text-2xs font-medium text-muted-foreground">{t("License")}</p>
          {licenseType || pills.length === 0 ? <p className="text-sm font-medium">{licenseType ?? t("No license terms set")}</p> : null}
          {pills.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {pills.map((pill) => (
                <Pill key={pill.label}>
                  {pill.icon}
                  {t(pill.label)}
                </Pill>
              ))}
            </div>
          )}
        </div>

        {details.length > 0 && (
          <div className="space-y-2">
            <p className="text-2xs font-medium text-muted-foreground">{t("Details")}</p>
            <ul className="flex flex-wrap gap-2">
              {details.slice(0, ATTRIBUTES_SHOWN).map((a) => (
                <li key={a.trait_type} className="max-w-full truncate rounded-full bg-muted px-3 py-1 text-xs">
                  <span className="text-muted-foreground">{a.trait_type}</span> <span className="font-medium">{String(a.value)}</span>
                </li>
              ))}
              {details.length > ATTRIBUTES_SHOWN && (
                <li>
                  <Link href={href} className="inline-block rounded-full px-3 py-1 text-xs font-medium text-primary">
                    {t("+{count} more", { count: details.length - ATTRIBUTES_SHOWN })}
                  </Link>
                </li>
              )}
            </ul>
          </div>
        )}

        {gated.status === "unlocked" && (
          <a
            href={gated.content.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-2xl bg-primary/10 p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Unlock className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-muted-foreground">{t("Holder content")}</span>
              <span className="block truncate text-sm font-medium">{gated.content.title || profile?.gatedContentTitle || t("Open")}</span>
            </span>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-primary" aria-hidden />
          </a>
        )}

        {soulbound && !archived && <p className="text-xs text-muted-foreground">{t("Bound to this account. It can't be sent or sold.")}</p>}

        {!archived && (
          <div className="mt-auto flex flex-wrap gap-2">
            <Button size="sm" variant="ghost" className={ACTION} onClick={() => void share()}>
              <Share2 aria-hidden />
              {copied ? t("Link copied") : t("Share")}
            </Button>
            {canSend && (
              <Button size="sm" variant="ghost" className={ACTION} onClick={() => actions!.transfer(token)}>
                <Send aria-hidden />
                {t("Send")}
              </Button>
            )}
            {canSell && (
              <Button size="sm" variant="ghost" className={ACTION} onClick={() => actions!.list(token)}>
                <Tag aria-hidden />
                {t("Sell")}
              </Button>
            )}
            {canCancel && (
              <Button size="sm" variant="ghost" className={ACTION} onClick={() => actions!.cancel(token)}>
                <XCircle aria-hidden />
                {t("Cancel listing")}
              </Button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export function PortfolioAssetEntrySkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-3xl bg-card ring-1 ring-border/60 md:flex-row">
      <div className="aspect-square w-full animate-pulse bg-foreground/[0.05] md:aspect-auto md:min-h-[18rem] md:w-2/5" />
      <div className="flex-1 space-y-3 p-6">
        <div className="h-4 w-24 animate-pulse rounded bg-muted" />
        <div className="h-7 w-2/3 animate-pulse rounded bg-muted" />
        <div className="h-4 w-full animate-pulse rounded bg-muted" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}
