"use client";

import { ImageIcon } from "lucide-react";
import { EmptyOrError } from "./empty-or-error.js";
import { LoadMoreSentinel } from "./load-more-sentinel.js";
import { PortfolioAssetEntry, PortfolioAssetEntrySkeleton } from "./portfolio-asset-entry.js";
import { useAssetActions as useDefaultAssetActions, type UsePortfolioAssetActions } from "./marketplace/portfolio-actions.js";
import { useOwnedTokens } from "../utils/use-tokens.js";
import { originKey, useAssetOrigins } from "../utils/use-asset-origin.js";
import { useT } from "../i18n/provider.js";

/** One asset fills the width; more sit two to a row on wide screens. */
const ONE = "grid gap-6";
const MANY = "grid gap-6 lg:grid-cols-2";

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
          <div className={ONE}>
            <PortfolioAssetEntrySkeleton />
          </div>
        }
      >
        <div className={tokens.length > 1 ? MANY : ONE}>
          {tokens.map((token) => (
            <PortfolioAssetEntry key={`${token.contractAddress}-${token.tokenId}`} token={token} holder={address} origin={origins.get(originKey(token)) ?? null} actions={actions} />
          ))}
        </div>
        <LoadMoreSentinel hasMore={hasMore} isLoading={isLoadingMore} onLoadMore={loadMore} />
      </EmptyOrError>
      {actions.dialogs}
    </>
  );
}
