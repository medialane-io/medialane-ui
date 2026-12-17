"use client";

import type { ApiToken, Chain } from "@medialane/sdk";
import { assetHref as buildAssetHref } from "@medialane/sdk";
import type { AssetOrigin } from "@medialane/sdk/starknet";
import { Loader2 } from "lucide-react";
import Link from "./link.js";
import { AnimatedTokenMedia } from "./animated-token-media.js";
import { AssetOriginLine, originShown } from "./asset-origin-line.js";
import { useMedialaneApp } from "./medialane-app.js";
import { isLivingRenderCollection } from "../data/living-render-collections.js";
import { ASSET_KIND_LABEL, tokenKind } from "../utils/token-kind.js";
import { useImageUrl } from "../utils/use-image-url.js";
import { useT } from "../i18n/provider.js";

export interface PortfolioAssetCardProps {
  token: ApiToken;
  origin: AssetOrigin | null;
}

/** An owned asset in the portfolio: the image, the title and one line under it. The whole card opens the asset, where its actions are. */
export function PortfolioAssetCard({ token, origin }: PortfolioAssetCardProps) {
  const t = useT();
  const resolveImage = useImageUrl();
  const { walletAddress } = useMedialaneApp();
  const chain = token.chain.toUpperCase() as Chain;
  const name = token.metadata?.name || `Token #${token.tokenId}`;
  const kind = tokenKind(token);
  const indexing = token.metadataStatus === "PENDING" || token.metadataStatus === "FETCHING";

  const label = token.isArchived ? t("Archived") : kind === "standard" ? null : t(ASSET_KIND_LABEL[kind]);
  const withOrigin = !!origin && originShown(origin, walletAddress);
  const collection = withOrigin ? null : origin?.collection.name || null;

  return (
    <Link
      href={buildAssetHref(chain, token.contractAddress, token.tokenId)}
      className="block min-w-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-foreground/[0.04] ring-1 ring-inset ring-border/40">
        <AnimatedTokenMedia
          image={resolveImage(token.metadata?.image, { width: 640 })}
          animationUrl={token.metadata?.animationUrl ?? null}
          live={isLivingRenderCollection(chain, token.contractAddress)}
          alt={name}
          mode="fill"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover"
          fallback={<div className="absolute inset-0 bg-muted" />}
        />
        {indexing && (
          <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-black/50 py-1.5 text-2xs text-white/80">
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
            {t("Indexing…")}
          </span>
        )}
      </div>

      <div className="mt-3 min-w-0 space-y-0.5 px-0.5">
        <h3 className="truncate text-[15px] font-semibold leading-snug">{name}</h3>
        {(label || withOrigin || collection) && (
          <div className="flex min-w-0 items-baseline text-xs text-muted-foreground">
            {label && <span className="shrink-0">{label}</span>}
            {label && (withOrigin || collection) && <span aria-hidden className="mx-1 shrink-0">·</span>}
            {withOrigin ? (
              <AssetOriginLine origin={origin} links={false} className="min-w-0 [&>p]:truncate" />
            ) : (
              collection && <span className="truncate">{collection}</span>
            )}
          </div>
        )}
      </div>
    </Link>
  );
}

export function PortfolioAssetCardSkeleton() {
  return (
    <div className="min-w-0">
      <div className="aspect-square w-full animate-pulse rounded-2xl bg-foreground/[0.05]" />
      <div className="mt-3 space-y-1.5 px-0.5">
        <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}
