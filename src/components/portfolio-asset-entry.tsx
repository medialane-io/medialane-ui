"use client";

import type { ReactNode } from "react";
import type { ApiToken, Chain } from "@medialane/sdk";
import { assetHref as buildAssetHref, collectionHref as buildCollectionHref } from "@medialane/sdk";
import type { AssetFamily, AssetOrigin } from "@medialane/sdk/starknet";
import { Archive, ArrowRightLeft, ArrowUpRight, GitBranch, Tag, XCircle } from "lucide-react";
import Link from "./link.js";
import { ActionButton } from "./action-button.js";
import { AccountName } from "./asset-origin-line.js";
import { CurrencyIcon } from "./currency-icon.js";
import { IP_TYPE_CONFIG } from "./ip-type-badge.js";
import { PopBurnButton } from "./pop-burn-button.js";
import { NonTransferableNote } from "./certificate-document.js";
import { CertificateLayout } from "./portfolio-certificate.js";
import { TicketLayout } from "./portfolio-ticket.js";
import {
  ArchivedLabel,
  EntryMedia,
  EntryTitle,
  FactList,
  MoreDetails,
  RightsSection,
  ShareButton,
  type EntryCommon,
  type EntryMediaProps,
  type Row,
  type Term,
} from "./portfolio-entry-parts.js";
import type { PortfolioAssetActions } from "./marketplace/portfolio-actions.js";
import { LICENSE_TYPES } from "../data/ip.js";
import { isLivingRenderCollection } from "../data/living-render-collections.js";
import { assetAttributes } from "../utils/asset-attributes.js";
import { windowStatus } from "../utils/event-window.js";
import { formatDisplayPrice } from "../utils/format.js";
import { useCollectionProfile } from "../utils/use-profiles.js";
import { useGatedContent } from "../utils/use-gated-content.js";
import { isSameAddress } from "../utils/same-address.js";
import { certificateLabel, isRemixable, isSoulbound, tokenKind } from "../utils/token-kind.js";
import { licenseSummary } from "../utils/license-summary.js";
import { readLicense, type License } from "../utils/license.js";
import { tokenSale } from "../utils/orders.js";
import { useImageUrl } from "../utils/use-image-url.js";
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

const DETAILS_SHOWN = 3;

/** A creator named in the metadata is the minter's own claim; who made the asset comes from the chain. */
const UNTRUSTED_TRAITS = new Set(["creator", "creator address", "author address", "minter"]);
const ADDRESS = /^0x[0-9a-fA-F]{30,64}$/;

/** What the license lets others do, as the card lists it. */
function licenseTerms(license: License): Term[] {
  const terms: Term[] = [];
  if (license.commercial !== null) terms.push(license.commercial ? { label: msg("Commercial use"), state: "yes" } : { label: msg("No commercial use"), state: "no" });
  if (license.derivatives === "not-allowed") terms.push({ label: msg("No remixing"), state: "no" });
  else if (license.derivatives) terms.push({ label: license.derivatives === "share-alike" ? msg("Remix with same license") : msg("Remixing"), state: "yes" });
  if (license.ai === "not-allowed") terms.push({ label: msg("No AI training"), state: "no" });
  else if (license.ai) terms.push({ label: license.ai === "training-only" ? msg("AI training only") : msg("AI training"), state: "yes" });
  if (license.territory) terms.push({ label: license.territory, state: "place" });
  return terms;
}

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
 * An owned asset as a card, laid out by what it is. A certificate or credential reads as a certificate and a ticket as a ticket
 * (see their layouts); any other asset shows its square media beside what is known about it — its type, collection,
 * who made it and when, its details and rights. Whatever the layout, what the owner can do runs across the bottom.
 */
export function PortfolioAssetEntry({ token, holder, origin, actions }: PortfolioAssetEntryProps) {
  const t = useT();
  const format = useFormat();
  const resolveImage = useImageUrl();
  const locale = useLocale();
  const { profile } = useCollectionProfile(token.contractAddress);
  const gated = useGatedContent(profile?.hasGatedContent ? token.contractAddress : undefined);

  const chain = token.chain.toUpperCase() as Chain;
  const href = buildAssetHref(chain, token.contractAddress, token.tokenId);
  const name = token.metadata?.name || `Token #${token.tokenId}`;
  const archived = !!token.isArchived;
  const family = origin?.family ?? null;
  const pop = family === "pop" || (!family && tokenKind(token) === "pop");
  const ticket = family === "ticket";
  const soulbound = origin?.soulbound ?? isSoulbound(token);
  const own = isSameAddress(origin?.creator, holder);
  const sale = archived ? undefined : tokenSale(token, holder);
  const { attributes, isDisplayAttr } = assetAttributes(token.metadata?.attributes);
  const details = attributes.filter(
    (a) => isDisplayAttr(a) && a.trait_type && !UNTRUSTED_TRAITS.has(a.trait_type.toLowerCase()) && a.value !== undefined && a.value !== "" && !ADDRESS.test(String(a.value)),
  );
  const quantity = token.standard === "ERC1155" ? Number(token.balances?.find((b) => isSameAddress(b.owner, holder))?.amount ?? 0) : 0;
  const collectionName = origin?.collection.name || profile?.displayName || null;
  const collectionImage = resolveImage(profile?.image ?? undefined, { width: 64 });

  const date = (seconds: number) => format.date(seconds * 1000, { day: "numeric", month: "short", year: "numeric" });
  const time = (seconds: number) => format.dateTime(seconds * 1000, { hour: "numeric", minute: "2-digit" });
  const dateTime = (seconds: number) => format.dateTime(seconds * 1000, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

  const ipType = IP_TYPE_CONFIG.find((c) => c.label === token.metadata?.ipType || c.apiValue === token.metadata?.ipType);
  const certificateKind = pop ? certificateLabel(token.service, token.metadata?.ipType) : null;
  const type = pop
    ? certificateKind && t(certificateKind)
    : family && KIND[family]
      ? t(KIND[family]!)
      : ipType
        ? t(ipType.label)
        : null;

  const by: Row | null =
    origin && family !== "external" && origin.creator && !own
      ? { label: t(BY[family as Exclude<AssetFamily, "external">]), value: <AccountName address={origin.creator} link /> }
      : null;
  const made: Row | null = origin?.createdAt ? { label: pop ? t("Issued") : t("Created"), value: date(origin.createdAt) } : null;
  const collection = collectionName ? (
    <Link
      href={buildCollectionHref(chain, token.contractAddress)}
      className="inline-flex max-w-full items-center gap-1.5 align-bottom underline-offset-4 focus-visible:underline"
    >
      {collectionImage && <img src={collectionImage} alt="" className="h-4 w-4 shrink-0 rounded object-cover" />}
      <span className="truncate">{collectionName}</span>
    </Link>
  ) : null;

  /** What is known beyond who made the asset and when. A ticket's stub shows how many are held. */
  const extras: Row[] = [];
  if (family === "membership" && origin?.window?.end) extras.push({ label: t("Valid until"), value: date(origin.window.end) });
  if (origin?.license?.expiresAt) extras.push({ label: t("Expires"), value: date(origin.license.expiresAt) });
  if (quantity > 1 && !ticket) extras.push({ label: t("Quantity"), value: format.number(quantity) });
  for (const a of details.slice(0, DETAILS_SHOWN)) extras.push({ label: a.trait_type!, value: String(a.value) });
  if (gated.status === "unlocked") {
    extras.push({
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
  const canRemix = owner && isRemixable(tokenKind(token), family);
  const canArchive = tradable && !!actions?.archive && token.standard === "ERC721";
  const canRemove = owner && pop;
  const hasButtons = canSell || tradable || canRemix || canArchive || canRemove;

  const ownerActions = owner && (sale?.price.formatted || hasButtons) && (
    <>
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
      {hasButtons && (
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
          {canRemove && (
            <div className="col-span-2 flex justify-end sm:ml-auto">
              <PopBurnButton collectionAddress={token.contractAddress} tokenId={token.tokenId} />
            </div>
          )}
        </div>
      )}
    </>
  );

  const media: EntryMediaProps = {
    href,
    name,
    image: resolveImage(token.metadata?.image, { width: 640 }) ?? null,
    animationUrl: token.metadata?.animationUrl ?? null,
    live: isLivingRenderCollection(chain, token.contractAddress),
    indexing: token.metadataStatus === "PENDING" || token.metadataStatus === "FETCHING",
  };
  const common: EntryCommon = { media, archived, actions: ownerActions || null };
  const more = <MoreDetails href={href} count={details.length - DETAILS_SHOWN} />;
  const bound = soulbound && !archived;

  if (pop) {
    const signatures = [by, made].filter((row): row is Row => !!row);
    return <CertificateLayout {...common} kind={type} serial={t("No. {id}", { id: token.tokenId })} collection={collection} signatures={signatures} extras={extras} more={more} bound={bound} />;
  }

  if (ticket) {
    const start = origin?.window?.start ?? null;
    const end = origin?.window?.end ?? null;
    const fields: Row[] = [];
    if (start) fields.push({ label: t("Event"), value: dateTime(start) });
    if (end) fields.push({ label: t("Ends"), value: start !== null && date(start) === date(end) ? time(end) : dateTime(end) });
    if (by) fields.push(by);
    if (collection) fields.push({ label: t("Collection"), value: collection });
    fields.push(...extras);
    const stub = start ? { month: format.date(start * 1000, { month: "short" }), day: format.date(start * 1000, { day: "2-digit" }), time: time(start) } : null;
    return <TicketLayout {...common} kind={type} status={windowStatus(start, end)} fields={fields} more={more} stub={stub} held={format.number(Math.max(quantity, 1))} />;
  }

  const license = readLicense(attributes, token.metadata?.licenseType);
  const custom = !license.type || license.type === "Custom";
  const named = LICENSE_TYPES.find((l) => l.value === license.type && !custom);
  const rights = named ? t(named.description) : (!custom ? license.type : null) ?? licenseSummary(attributes) ?? t("No license terms set");
  const rows: Row[] = [];
  if (type) rows.push({ label: t("Type"), value: type });
  if (collection) rows.push({ label: t("Collection"), value: collection });
  if (by) rows.push(by);
  if (made) rows.push(made);
  rows.push(...extras);

  return <AssetLayout {...common} rows={rows} more={more} rights={rights} terms={licenseTerms(license)} bound={bound} />;
}

interface AssetLayoutProps extends EntryCommon {
  rows: Row[];
  more: ReactNode;
  rights: string;
  terms: Term[];
  bound: boolean;
}

/** Any other asset: the square media beside its facts and rights; on phones a thumbnail beside the name. */
function AssetLayout({ media, archived, actions, rows, more, rights, terms, bound }: AssetLayoutProps) {
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border/60 bg-card">
      <div className="grid flex-1 grid-cols-[6rem_minmax(0,1fr)] gap-x-3 p-3 sm:grid-cols-2 sm:grid-rows-[auto_1fr] sm:gap-x-0 sm:p-0">
        <EntryMedia
          {...media}
          className="aspect-square w-24 self-start rounded-xl sm:row-span-2 sm:w-full sm:rounded-none"
          sizes="(max-width: 640px) 96px, (max-width: 1024px) 50vw, 25vw"
        />

        <header className="flex min-w-0 items-start gap-2 sm:px-5 sm:pt-5">
          <div className="min-w-0 flex-1">
            {archived && <ArchivedLabel />}
            <EntryTitle href={media.href} name={media.name} className="text-lg" />
          </div>
          {!archived && <ShareButton href={media.href} name={media.name} />}
        </header>

        <div className="col-span-2 min-w-0 pt-3 sm:col-span-1 sm:col-start-2 sm:px-5 sm:pb-5">
          <FactList rows={rows} />
          {more}
          <RightsSection rights={rights} terms={terms} className="mt-4 border-t border-border/60 pt-4" />
          {bound && <NonTransferableNote className="mt-4" />}
        </div>
      </div>

      {actions && <footer className="space-y-3 border-t border-border/60 p-3 sm:px-5 sm:py-4">{actions}</footer>}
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
