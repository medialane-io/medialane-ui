"use client";

import { ImageIcon } from "lucide-react";
import { EmptyOrError } from "./empty-or-error.js";
import { LoadMoreSentinel } from "./load-more-sentinel.js";
import { PortfolioAssetCard, PortfolioAssetCardSkeleton } from "./portfolio-asset-card.js";
import { useOwnedTokens } from "../utils/use-tokens.js";
import { originKey, useAssetOrigins } from "../utils/use-asset-origin.js";
import { useT } from "../i18n/provider.js";

/** Up to this many owned assets show large, one to a row on phones; more show smaller, two to a row. */
export const LARGE_MAX = 4;

const LARGE_GRID = "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";
const DENSE_GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5";

/** The signed-in account's assets. Each card opens its asset, where the actions are. */
export function PortfolioAssets({ address }: { address: string }) {
  const t = useT();
  const { tokens, isLoading, isLoadingMore, hasMore, loadMore, error, mutate } = useOwnedTokens(address);
  const { origins } = useAssetOrigins(tokens);
  const large = tokens.length <= LARGE_MAX && !hasMore;

  return (
    <EmptyOrError
      isLoading={isLoading}
      error={error}
      isEmpty={tokens.length === 0}
      onRetry={() => void mutate()}
      emptyTitle={t("No assets yet")}
      emptyDescription={t("Create your first asset to get started.")}
      emptyCta={{ label: t("Create your first NFT"), href: "/launchpad/single-editions" }}
      emptyIcon={<ImageIcon className="h-7 w-7 text-muted-foreground" />}
      skeletonNode={
        <div className={LARGE_GRID}>
          {Array.from({ length: 2 }).map((_, i) => <PortfolioAssetCardSkeleton key={i} />)}
        </div>
      }
    >
      <div className={large ? LARGE_GRID : DENSE_GRID} data-portfolio-layout={large ? "large" : "dense"}>
        {tokens.map((token) => (
          <PortfolioAssetCard key={`${token.contractAddress}-${token.tokenId}`} token={token} origin={origins.get(originKey(token)) ?? null} compact={!large} />
        ))}
      </div>
      <LoadMoreSentinel hasMore={hasMore} isLoading={isLoadingMore} onLoadMore={loadMore} />
    </EmptyOrError>
  );
}
