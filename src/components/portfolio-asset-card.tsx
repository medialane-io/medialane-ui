"use client";

import type { ApiToken, Chain } from "@medialane/sdk";
import { assetHref as buildAssetHref, collectionHref as buildCollectionHref } from "@medialane/sdk";
import type { AssetOrigin } from "@medialane/sdk/starknet";
import { Archive, ArrowRightLeft, ArrowUpRight, Flag, GitBranch, Layers, Loader2, MoreHorizontal, Share2, Tag, XCircle } from "lucide-react";
import Link from "./link.js";
import { AnimatedTokenMedia } from "./animated-token-media.js";
import { AssetOriginLine } from "./asset-origin-line.js";
import { PriceDisplay } from "./price-display.js";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "./dropdown-menu.js";
import { isLivingRenderCollection } from "../data/living-render-collections.js";
import { ASSET_KIND_LABEL, isSoulbound, tokenKind } from "../utils/token-kind.js";
import { useImageUrl } from "../utils/use-image-url.js";
import { shareOrCopy } from "../utils/share.js";
import { useT } from "../i18n/provider.js";

export interface PortfolioAssetCardProps {
  token: ApiToken;
  origin: AssetOrigin | null;
  usdValue?: string | null;
  onList?: (token: ApiToken) => void;
  onTransfer?: (token: ApiToken) => void;
  onCancel?: (token: ApiToken) => void;
  onArchive?: (token: ApiToken) => void;
  onReport?: (token: ApiToken) => void;
}

const listingOf = (token: ApiToken) =>
  token.isArchived ? undefined : token.activeOrders?.find((o) => o.offer.itemType === "ERC721" || o.offer.itemType === "ERC1155");

/** An owned asset in the portfolio: the whole card opens the asset; its actions are in the menu on the image. */
export function PortfolioAssetCard({ token, origin, usdValue, onList, onTransfer, onCancel, onArchive, onReport }: PortfolioAssetCardProps) {
  const t = useT();
  const resolveImage = useImageUrl();
  const chain = token.chain.toUpperCase() as Chain;
  const href = buildAssetHref(chain, token.contractAddress, token.tokenId);
  const name = token.metadata?.name || `Token #${token.tokenId}`;
  const kind = tokenKind(token);
  const archived = !!token.isArchived;
  const soulbound = isSoulbound(token);
  const listing = listingOf(token);
  const indexing = token.metadataStatus === "PENDING" || token.metadataStatus === "FETCHING";

  const canSell = !archived && !soulbound && !listing && !!onList;
  const canTransfer = !archived && !soulbound && !!onTransfer;
  const canCancel = !archived && !!listing && !!onCancel;
  const canArchive = !archived && token.standard === "ERC721" && !!onArchive;

  const share = () => void shareOrCopy(name, typeof window === "undefined" ? href : `${window.location.origin}${href}`);

  return (
    <article className="group relative min-w-0">
      <Link href={href} className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-foreground/[0.04] ring-1 ring-inset ring-border/40">
          <AnimatedTokenMedia
            image={resolveImage(token.metadata?.image, { width: 640 })}
            animationUrl={token.metadata?.animationUrl ?? null}
            live={isLivingRenderCollection(chain, token.contractAddress)}
            alt={name}
            mode="fill"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.03]"
            fallback={<div className="absolute inset-0 bg-muted" />}
          />
          {(archived || kind !== "standard") && (
            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-background/85 px-2.5 py-1 text-xs font-medium text-foreground backdrop-blur-md">
              {archived ? (
                <>
                  <Archive className="h-3 w-3" aria-hidden />
                  {t("Archived")}
                </>
              ) : (
                t(ASSET_KIND_LABEL[kind])
              )}
            </span>
          )}
          {indexing && (
            <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-black/50 py-1.5 text-2xs text-white/80 backdrop-blur-sm">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
              {t("Indexing…")}
            </span>
          )}
        </div>

        <div className="mt-3 min-w-0 space-y-0.5 px-0.5">
          {origin?.collection.name && <p className="truncate text-xs text-muted-foreground">{origin.collection.name}</p>}
          <div className="flex items-start justify-between gap-3">
            <h3 className="min-w-0 truncate text-[15px] font-semibold leading-snug">{name}</h3>
            {listing && (
              <div className="shrink-0">
                <PriceDisplay amountFormatted={listing.price.formatted} currency={listing.price.currency} usdValue={usdValue ?? null} scale="row" />
              </div>
            )}
          </div>
          {origin && <AssetOriginLine origin={origin} links={false} className="[&>p]:truncate" />}
        </div>
      </Link>

      <div className="absolute right-3 top-3 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 md:has-[[data-state=open]]:opacity-100">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={t("More actions")}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-background/85 text-foreground shadow-sm backdrop-blur-md transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem asChild>
              <Link href={href} className="flex items-center gap-2">
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                {t("View asset")}
              </Link>
            </DropdownMenuItem>
            {!archived && (
              <DropdownMenuItem className="flex items-center gap-2" onClick={share}>
                <Share2 className="h-3.5 w-3.5 text-muted-foreground" />
                {t("Share")}
              </DropdownMenuItem>
            )}
            {(canSell || canCancel || canTransfer || canArchive) && <DropdownMenuSeparator />}
            {canSell && (
              <DropdownMenuItem className="flex items-center gap-2" onClick={() => onList!(token)}>
                <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                {t("Sell")}
              </DropdownMenuItem>
            )}
            {canCancel && (
              <DropdownMenuItem className="flex items-center gap-2" onClick={() => onCancel!(token)}>
                <XCircle className="h-3.5 w-3.5 text-muted-foreground" />
                {t("Cancel listing")}
              </DropdownMenuItem>
            )}
            {canTransfer && (
              <DropdownMenuItem className="flex items-center gap-2" onClick={() => onTransfer!(token)}>
                <ArrowRightLeft className="h-3.5 w-3.5 text-muted-foreground" />
                {t("Transfer")}
              </DropdownMenuItem>
            )}
            {!archived && (
              <DropdownMenuItem asChild>
                <Link href={`/create/remix/${token.contractAddress}/${token.tokenId}`} className="flex items-center gap-2">
                  <GitBranch className="h-3.5 w-3.5 text-muted-foreground" />
                  {t("Remix")}
                </Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href={buildCollectionHref(chain, token.contractAddress)} className="flex items-center gap-2">
                <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                {t("View collection")}
              </Link>
            </DropdownMenuItem>
            {canArchive && (
              <DropdownMenuItem className="flex items-center gap-2 text-destructive focus:text-destructive" onClick={() => onArchive!(token)}>
                <Archive className="h-3.5 w-3.5" />
                {t("Permanent archive")}
              </DropdownMenuItem>
            )}
            {onReport && (
              <DropdownMenuItem className="flex items-center gap-2 text-muted-foreground focus:text-muted-foreground" onClick={() => onReport(token)}>
                <Flag className="h-3.5 w-3.5" />
                {t("Report")}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </article>
  );
}

export function PortfolioAssetCardSkeleton() {
  return (
    <div className="min-w-0">
      <div className="aspect-square w-full animate-pulse rounded-2xl bg-foreground/[0.05]" />
      <div className="mt-3 space-y-1.5 px-0.5">
        <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}
