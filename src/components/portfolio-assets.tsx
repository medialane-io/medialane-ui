"use client";

import { ImageIcon } from "lucide-react";
import { EmptyOrError } from "./empty-or-error.js";
import { LoadMoreSentinel } from "./load-more-sentinel.js";
import { PortfolioAssetEntry, PortfolioAssetEntrySkeleton } from "./portfolio-asset-entry.js";
import { useAssetActions as useDefaultAssetActions, type UsePortfolioAssetActions } from "./marketplace/portfolio-actions.js";
import { useOwnedTokens } from "../utils/use-tokens.js";
import { originKey, useAssetOrigins } from "../utils/use-asset-origin.js";
import { useT } from "../i18n/provider.js";

/** More than one asset: square cards, one to a row on phones, up to three on wide screens. */
const GRID = "grid gap-4 sm:grid-cols-2 xl:grid-cols-3";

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
          <PortfolioAssetEntrySkeleton featured />
        }
      >
        <div className={tokens.length > 1 ? GRID : undefined}>
          {tokens.map((token) => (
            <PortfolioAssetEntry
              key={`${token.contractAddress}-${token.tokenId}`}
              token={token}
              holder={address}
              origin={origins.get(originKey(token)) ?? null}
              actions={actions}
              featured={tokens.length === 1}
            />
          ))}
        </div>
        <LoadMoreSentinel hasMore={hasMore} isLoading={isLoadingMore} onLoadMore={loadMore} />
      </EmptyOrError>
      {actions.dialogs}
    </>
  );
}
