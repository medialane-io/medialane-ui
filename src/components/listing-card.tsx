"use client";

import { useState } from "react";
import Link from "./link.js";
import { Zap, ArrowUpRight } from "lucide-react";
import { MotionCard } from "./motion-primitives.js";
import { AnimatedTokenMedia } from "./animated-token-media.js";
import { PriceDisplay } from "./price-display.js";
import { isLivingRenderCollection } from "../data/living-render-collections.js";
import { assetHref as buildAssetHref, type ApiOrder, type Chain } from "@medialane/sdk";
import { useImageUrl } from "../utils/use-image-url.js";
import { useT } from "../i18n/provider.js";
import { ActionButton } from "./action-button.js";
import { CARD_MAIN_BUTTON } from "./card-classes.js";

type OrderWithAnimation = ApiOrder & { token: (ApiOrder["token"] & { animationUrl?: string | null }) | null };

export interface ListingCardProps {
  order: ApiOrder;
  onBuy?: (order: ApiOrder) => void;

  overflowMenu?: React.ReactNode;

  imageUrl?: string | null;

  usdValue?: string | null;
}

export function ListingCard({ order: rawOrder, onBuy, overflowMenu, imageUrl, usdValue }: ListingCardProps) {
  const t = useT();
  const resolveImage = useImageUrl();
  const order = rawOrder as OrderWithAnimation;
  const [imgError, setImgError] = useState(false);
  const isListing = order.offer.itemType === "ERC721" || order.offer.itemType === "ERC1155";
  const name = order.token?.name ?? `Token #${order.nftTokenId}`;
  const image = imageUrl !== undefined ? imageUrl : (order.token?.image ? resolveImage(order.token.image, { width: 480 }) : null);

  const animationUrl = order.token?.animationUrl ?? null;
  const live = !!(order.chain && order.nftContract) && isLivingRenderCollection(order.chain.toUpperCase() as Chain, order.nftContract!);
  const assetHref = buildAssetHref("STARKNET", order.nftContract ?? "", order.nftTokenId ?? "");

  return (
    <MotionCard className="group flex flex-col overflow-hidden rounded-2xl bg-card">
      <Link href={assetHref} className="flex flex-1 flex-col">
        <div className="relative aspect-square shrink-0 bg-foreground/[0.04] overflow-hidden">
          <AnimatedTokenMedia
            image={image}
            animationUrl={animationUrl}
            live={live}
            alt={name}
            mode="fill"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover"
            imgError={imgError}
            onImageError={() => setImgError(true)}
            fallback={
              <div className="absolute inset-0 bg-muted" />
            }
          />
        </div>

        <div className="flex-1 space-y-1 border-x border-border/60 px-3.5 pt-3.5 pb-2.5">
          <p className="text-sm font-medium truncate">{name}</p>
          <PriceDisplay amountFormatted={order.price?.formatted} currency={order.price?.currency} usdValue={usdValue} scale="card" />
        </div>
      </Link>

      <div className="flex items-center gap-1.5 rounded-b-2xl border-x border-b border-border/60 px-3.5 pb-3.5">
        {isListing && onBuy ? (
          <ActionButton ring small icon={<Zap className="h-4 w-4" />} className={CARD_MAIN_BUTTON} onClick={() => onBuy(order)}>
            {t("Buy")}
          </ActionButton>
        ) : (
          <ActionButton small asChild className={CARD_MAIN_BUTTON}>
            <Link href={assetHref}>
              <ArrowUpRight className="h-4 w-4" />
              {t("View")}
            </Link>
          </ActionButton>
        )}
        {overflowMenu}
      </div>
    </MotionCard>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl bg-card">
      <div className="aspect-square w-full bg-foreground/[0.04] animate-pulse" />
      <div className="rounded-b-2xl border-x border-b border-border/60 p-3.5 space-y-2.5">
        <div className="space-y-1">
          <div className="h-5 w-3/4 bg-muted animate-pulse rounded-full" />
          <div className="h-6 w-1/2 bg-muted animate-pulse rounded-full" />
        </div>
        <div className="h-10 w-full bg-muted animate-pulse rounded-xl" />
      </div>
    </div>
  );
}
