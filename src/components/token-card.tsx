"use client";

import Link from "./link.js";
import {
  Loader2, ArrowUpRight, MoreHorizontal, Zap, HandCoins, Tag,
  Layers, GitBranch, Flag, UserCircle2, ArrowRightLeft, XCircle, Archive,
} from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "./dropdown-menu.js";
import { formatDisplayPrice } from "../utils/format.js";
import { CurrencyIcon } from "./currency-icon.js";
import { PriceDisplay } from "./price-display.js";
import { SoulboundBadge } from "./soulbound-card.js";
import { isSoulbound, tokenKind } from "../utils/token-kind.js";
import { AnimatedTokenMedia } from "./animated-token-media.js";
import { isLivingRenderCollection } from "../data/living-render-collections.js";
import { assetHref as buildAssetHref, collectionHref as buildCollectionHref } from "@medialane/sdk";
import type { ApiToken, Chain } from "@medialane/sdk";
import type { AssetOrigin } from "@medialane/sdk/starknet";
import { AssetOriginLine } from "./asset-origin-line.js";
import { ShareButton } from "./share-button.js";
import { tokenProfileLink } from "../utils/token-profile-link.js";
import { useImageUrl } from "../utils/use-image-url.js";
import { useT } from "../i18n/provider.js";
import { ActionButton } from "./action-button.js";
import { CARD_ICON_BUTTON, CARD_MAIN_BUTTON } from "./card-classes.js";



export interface TokenCardProps {
  token: ApiToken;
  isOwner?: boolean;
  onList?: (token: ApiToken) => void;
  onTransfer?: (token: ApiToken) => void;
  onCancel?: (token: ApiToken) => void;
  onArchive?: (token: ApiToken) => void;
  onBuy?: (token: ApiToken) => void;
  onOffer?: (token: ApiToken) => void;
  onReport?: (token: ApiToken) => void;

  usdValue?: string | null;
  /** On-chain origin, shown on the owner's card. */
  origin?: AssetOrigin | null;
}

type TokenCardActions = Pick<TokenCardProps, "onList" | "onTransfer" | "onArchive" | "onCancel" | "onBuy" | "onOffer">;

const tokenName = (token: ApiToken) => token.metadata?.name || `Token #${token.tokenId}`;

/** The handlers that apply: none on an archived token, no sell or transfer on a soulbound one. */
function activeHandlers(token: ApiToken, handlers: TokenCardActions): TokenCardActions {
  if (token.isArchived) return {};
  return isSoulbound(token) ? { ...handlers, onList: undefined, onTransfer: undefined } : handlers;
}

function activeListing(token: ApiToken) {
  return token.isArchived ? undefined : token.activeOrders?.find((o) => o.offer.itemType === "ERC721" || o.offer.itemType === "ERC1155");
}

export function TokenCard({ token, isOwner = false, onReport, usdValue, origin, ...handlers }: TokenCardProps) {
  const t = useT();
  const archived = token.isArchived;
  const soulbound = isSoulbound(token);
  const { onList } = activeHandlers(token, handlers);
  const resolveImage = useImageUrl();
  const name = tokenName(token);
  const image = resolveImage(token.metadata?.image, { width: 480 });
  const animationUrl = token.metadata?.animationUrl ?? null;
  const listingOrder = activeListing(token);
  const hoverSell = isOwner && !listingOrder && onList;

  const chain = token.chain.toUpperCase() as Chain;
  const live = isLivingRenderCollection(chain, token.contractAddress);
  const assetHref = buildAssetHref(chain, token.contractAddress, token.tokenId);

  return (
    <div className="rounded-2xl bg-card overflow-hidden group relative flex flex-col w-full">
      <Link href={assetHref} className="flex flex-col flex-1">

        <div className="relative aspect-square bg-foreground/[0.04] overflow-hidden shrink-0">
          <AnimatedTokenMedia
            image={image}
            animationUrl={animationUrl}
            live={live}
            alt={name}
            mode="fill"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 22vw"
            className="object-cover"
            fallback={
              <div className="absolute inset-0 bg-muted" />
            }
          />

          {archived && (
            <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/30 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">
              <Archive className="h-3 w-3" aria-hidden />
              {t("Archived")}
            </span>
          )}

          {hoverSell && (
            <div className="absolute right-2 top-2 hidden md:group-hover:flex">
              <ActionButton small icon={<Tag className="h-4 w-4" />} onClick={(e) => { e.preventDefault(); e.stopPropagation(); onList(token); }}>
                {t("Sell")}
              </ActionButton>
            </div>
          )}

          {(token.metadataStatus === "PENDING" || token.metadataStatus === "FETCHING") && (
            <div className="absolute bottom-0 inset-x-0 flex items-center justify-center gap-1.5 bg-black/50 backdrop-blur-sm py-1.5">
              <Loader2 className="h-3 w-3 animate-spin text-white/70" />
              <span className="text-2xs text-white/70">{t("Indexing…")}</span>
            </div>
          )}
        </div>

        <div className="border-x border-border/60 px-3 pt-2.5 pb-4 flex-1 space-y-1">
          <p className="text-base font-bold line-clamp-2 leading-snug">{name}</p>
          {soulbound && <SoulboundBadge />}
          {isOwner && origin && <AssetOriginLine origin={origin} />}
          {listingOrder && (
            <div className="flex justify-end">
              <PriceDisplay
                amountFormatted={listingOrder.price.formatted}
                currency={listingOrder.price.currency}
                usdValue={usdValue}
                scale="card"
              />
            </div>
          )}
        </div>
      </Link>

      <div className="rounded-b-2xl border-x border-b border-border/60 px-3 pb-3 flex items-center gap-1.5">
        <TokenActions token={token} isOwner={isOwner} origin={origin} onReport={onReport} {...handlers} />
      </div>
    </div>
  );
}

export interface TokenActionsProps extends TokenCardActions {
  token: ApiToken;
  isOwner?: boolean;
  origin?: AssetOrigin | null;
  onReport?: (token: ApiToken) => void;
}

/** A token's main action and its ⋯ menu, shared by the card and the portfolio showcase. */
export function TokenActions({ token, isOwner = false, origin, onReport, ...handlers }: TokenActionsProps) {
  const t = useT();
  const { onList, onTransfer, onArchive, onCancel, onBuy, onOffer } = activeHandlers(token, handlers);
  const listingOrder = activeListing(token);
  const name = tokenName(token);
  const profileLink = tokenProfileLink(token);
  const hasPrimaryAction = isOwner ? false : listingOrder ? !!onBuy : !!onOffer;
  const family = origin?.family ?? tokenKind(token);
  const ownerAction = !isOwner ? null : family === "pop" ? "share" : family === "ticket" || family === "membership" ? "open" : "view";

  const chain = token.chain.toUpperCase() as Chain;
  const assetHref = buildAssetHref(chain, token.contractAddress, token.tokenId);
  const collectionHref = buildCollectionHref(chain, token.contractAddress);
  const remixHref = `/create/remix/${token.contractAddress}/${token.tokenId}`;

  const handleBuy = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onBuy?.(token);
  };

  const handleOffer = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onOffer?.(token);
  };

  return (
    <>

      {ownerAction === "share" ? (
        <ShareButton title={name} url={typeof window === "undefined" ? assetHref : `${window.location.origin}${assetHref}`} className={CARD_MAIN_BUTTON} />
      ) : !hasPrimaryAction && (
        <ActionButton small asChild className={CARD_MAIN_BUTTON}>
          <Link href={assetHref}>
            <ArrowUpRight className="h-4 w-4" />
            {ownerAction === "open" ? t("Open") : t("View")}
          </Link>
        </ActionButton>
      )}

      {isOwner ? null : listingOrder && onBuy ? (
        <ActionButton ring small icon={<Zap className="h-4 w-4" />} className={CARD_MAIN_BUTTON} onClick={handleBuy}>
          {t("Buy")}
        </ActionButton>
      ) : !listingOrder && onOffer ? (
        <ActionButton small icon={<HandCoins className="h-4 w-4" />} className={CARD_MAIN_BUTTON} onClick={handleOffer}>
          {t("Offer")}
        </ActionButton>
      ) : null}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <ActionButton small className={CARD_ICON_BUTTON} aria-label={t("More actions")}>
            <MoreHorizontal className="h-4 w-4" />
          </ActionButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">

          <DropdownMenuItem asChild>
            <Link href={assetHref} className="flex items-center gap-2">
              <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
              {t("View asset")}
            </Link>
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          {isOwner ? (
            <>
              {!listingOrder && onList && (
                <DropdownMenuItem
                  className="flex items-center gap-2 text-brand-purple focus:text-brand-purple"
                  onClick={() => onList(token)}
                >
                  <Tag className="h-3.5 w-3.5" />
                  {t("Sell")}
                </DropdownMenuItem>
              )}
              {onTransfer && (
                <DropdownMenuItem
                  className="flex items-center gap-2"
                  onClick={() => onTransfer(token)}
                >
                  <ArrowRightLeft className="h-3.5 w-3.5 text-muted-foreground" />
                  {t("Transfer")}
                </DropdownMenuItem>
              )}
              {onArchive && token.standard === "ERC721" && (
                <DropdownMenuItem
                  className="flex items-center gap-2 text-destructive focus:text-destructive"
                  onClick={() => onArchive(token)}
                >
                  <Archive className="h-3.5 w-3.5" />
                  {t("Permanent archive")}
                </DropdownMenuItem>
              )}
              {listingOrder && onCancel && (
                <DropdownMenuItem
                  className="flex items-center gap-2 text-brand-orange focus:text-brand-orange"
                  onClick={() => onCancel(token)}
                >
                  <XCircle className="h-3.5 w-3.5" />
                  {t("Cancel listing")}
                </DropdownMenuItem>
              )}
            </>
          ) : (
            <>
              {listingOrder && onBuy && (
                <DropdownMenuItem
                  className="flex items-center gap-2 text-brand-blue focus:text-brand-blue"
                  onClick={handleBuy}
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span className="flex items-center gap-1">
                    {t("Buy —")}
                    <CurrencyIcon symbol={listingOrder.price.currency} size={12} />
                    {formatDisplayPrice(listingOrder.price.formatted)}
                  </span>
                </DropdownMenuItem>
              )}
              {onOffer && (
                <DropdownMenuItem
                  className="flex items-center gap-2 text-brand-orange focus:text-brand-orange"
                  onClick={handleOffer}
                >
                  <HandCoins className="h-3.5 w-3.5" />
                  {t("Make offer")}
                </DropdownMenuItem>
              )}
            </>
          )}

          <DropdownMenuItem asChild>
            <Link href={remixHref} className="flex items-center gap-2 text-brand-purple focus:text-brand-purple">
              <GitBranch className="h-3.5 w-3.5" />
              {t("Remix")}
            </Link>
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem asChild>
            <Link href={collectionHref} className="flex items-center gap-2">
              <Layers className="h-3.5 w-3.5 text-muted-foreground" />
              {t("View collection")}
            </Link>
          </DropdownMenuItem>

          {profileLink && (
            <DropdownMenuItem asChild>
              <Link href={profileLink.href} className="flex items-center gap-2">
                <UserCircle2 className="h-3.5 w-3.5 text-muted-foreground" />
                {t(profileLink.label)}
              </Link>
            </DropdownMenuItem>
          )}

          {onReport && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="flex items-center gap-2 text-muted-foreground focus:text-muted-foreground"
                onClick={() => onReport(token)}
              >
                <Flag className="h-3.5 w-3.5" />
                {t("Report")}
              </DropdownMenuItem>
            </>
          )}

        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

export function TokenCardSkeleton() {
  return (
    <div className="rounded-2xl bg-card overflow-hidden flex flex-col w-full">
      <div className="aspect-square w-full animate-pulse bg-foreground/[0.04]" />
      <div className="border-x border-border/60 px-3 pt-2.5 pb-4 space-y-1">
        <div className="h-5 w-3/4 rounded-xl animate-pulse bg-muted" />
        <div className="flex justify-end">
          <div className="h-5 w-16 rounded-xl animate-pulse bg-muted" />
        </div>
      </div>
      <div className="rounded-b-2xl border-x border-b border-border/60 px-3 pb-3 flex items-center gap-1.5">
        <div className="h-10 flex-1 rounded-xl animate-pulse bg-muted" />
        <div className="h-10 w-10 rounded-xl animate-pulse bg-muted shrink-0" />
      </div>
    </div>
  );
}
