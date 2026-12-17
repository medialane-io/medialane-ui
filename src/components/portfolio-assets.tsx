"use client";

import { ImageIcon } from "lucide-react";
import { EmptyOrError } from "./empty-or-error.js";
import { LoadMoreSentinel } from "./load-more-sentinel.js";
import { PortfolioAssetEntry, PortfolioAssetEntrySkeleton } from "./portfolio-asset-entry.js";
import { useAssetActions as useDefaultAssetActions, type UsePortfolioAssetActions } from "./marketplace/portfolio-actions.js";
import { useOwnedTokens } from "../utils/use-tokens.js";
import { originKey, useAssetOrigins } from "../utils/use-asset-origin.js";
import { useT } from "../i18n/provider.js";

/** Square cards as on the platform's other grids; on phones each is a row with a thumbnail. */
const GRID = "grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4";

/** The signed-in account's assets, each with what is known about it and what can be done with it. */
export function PortfolioAssets({ address, useActions = useDefaultAssetActions }: { address: string; useActions?: UsePortfolioAssetActions }) {
  const t = useT();
  const { tokens, isLoading, isLoadingMore, hasMore, loadMore, error, mutate } = useOwnedTokens(address);
  const actions = useActions({ refresh: () => void mutate() });
  const { origins } = useAssetOrigins(tokens);

  return (
    <>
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
          <div className={GRID}>
            <PortfolioAssetEntrySkeleton />
            <PortfolioAssetEntrySkeleton />
          </div>
        }
      >
        <div className={GRID}>
          {tokens.map((token) => (
            <PortfolioAssetEntry
              key={`${token.contractAddress}-${token.tokenId}`}
              token={token}
              holder={address}
              origin={origins.get(originKey(token)) ?? null}
              actions={actions}
            />
          ))}
        </div>
        <LoadMoreSentinel hasMore={hasMore} isLoading={isLoadingMore} onLoadMore={loadMore} />
      </EmptyOrError>
      {actions.dialogs}
    </>
  );
}
