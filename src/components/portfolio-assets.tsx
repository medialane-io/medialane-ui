"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { ApiToken } from "@medialane/sdk";
import { ImageIcon } from "lucide-react";
import { EmptyOrError } from "./empty-or-error.js";
import { LoadMoreSentinel } from "./load-more-sentinel.js";
import { PortfolioAssetCard, PortfolioAssetCardSkeleton } from "./portfolio-asset-card.js";
import { ReportDialog } from "./report-dialog.js";
import { orderUsd } from "../utils/order-usd.js";
import { useUsdPrices } from "../utils/use-usd-prices.js";
import { useOwnedTokens } from "../utils/use-tokens.js";
import { useT } from "../i18n/provider.js";
import { useAssetActions as useDefaultAssetActions } from "./marketplace/portfolio-actions.js";
import { PortfolioAssetsToolbar, applyPortfolioFilter, type PortfolioFilter } from "./portfolio-assets-toolbar.js";
import { originKey, useAssetOrigins } from "../utils/use-asset-origin.js";
import { tokenKind, type AssetKind } from "../utils/token-kind.js";

/** Up to this many owned assets show large; more show in a denser grid with search and filters. */
export const SHOWCASE_MAX = 4;

const LARGE_GRID = "grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";
const DENSE_GRID = "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

export interface PortfolioAssetActions {
  list: (token: ApiToken) => void;
  transfer: (token: ApiToken) => void;
  cancel: (token: ApiToken) => void;
  archive?: (token: ApiToken) => void;
  dialogs?: ReactNode;
}

export type UsePortfolioAssetActions = (context: { refresh: () => void }) => PortfolioAssetActions;

function usdFor(token: ApiToken, prices: ReturnType<typeof useUsdPrices>): string | null {
  const order = token.activeOrders?.find((o) => o.offer.itemType === "ERC721" || o.offer.itemType === "ERC1155");
  return orderUsd(order?.price, prices);
}

export function PortfolioAssets({ address, useActions = useDefaultAssetActions }: { address: string; useActions?: UsePortfolioAssetActions }) {
  const t = useT();
  const [reportToken, setReportToken] = useState<ApiToken | null>(null);
  const { tokens, isLoading, isLoadingMore, hasMore, loadMore, error, mutate } = useOwnedTokens(address);
  const prices = useUsdPrices();
  const actions = useActions({ refresh: () => void mutate() });
  const { origins } = useAssetOrigins(tokens);
  const [filter, setFilter] = useState<PortfolioFilter>({ query: "", kind: "all", sort: "newest" });
  const showcase = tokens.length <= SHOWCASE_MAX && !hasMore;
  const kinds = useMemo(() => [...new Set(tokens.map(tokenKind))] as AssetKind[], [tokens]);
  const visible = useMemo(() => applyPortfolioFilter(tokens, filter, tokenKind), [tokens, filter]);
  const handlers = { onList: actions.list, onTransfer: actions.transfer, onCancel: actions.cancel, onArchive: actions.archive, onReport: setReportToken };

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
          <div className={DENSE_GRID}>
            {Array.from({ length: 10 }).map((_, i) => <PortfolioAssetCardSkeleton key={i} />)}
          </div>
        }
      >
        {showcase ? (
          <div className={LARGE_GRID} data-portfolio-layout="large">
            {tokens.map((token) => (
              <PortfolioAssetCard
                key={`${token.contractAddress}-${token.tokenId}`}
                token={token}
                origin={origins.get(originKey(token)) ?? null}
                usdValue={usdFor(token, prices)}
                {...handlers}
              />
            ))}
          </div>
        ) : (
          <>
            <PortfolioAssetsToolbar filter={filter} kinds={kinds} onChange={setFilter} />
            {visible.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">{t("No assets match")}</p>
            ) : (
              <div className={DENSE_GRID} data-portfolio-layout="dense">
                {visible.map((token) => (
                  <PortfolioAssetCard
                    key={`${token.contractAddress}-${token.tokenId}`}
                    token={token}
                    origin={origins.get(originKey(token)) ?? null}
                    usdValue={usdFor(token, prices)}
                    {...handlers}
                  />
                ))}
              </div>
            )}
          </>
        )}
        <LoadMoreSentinel hasMore={hasMore} isLoading={isLoadingMore} onLoadMore={loadMore} />
      </EmptyOrError>
      {actions.dialogs}
      {reportToken && (
        <ReportDialog
          open={!!reportToken}
          onOpenChange={(open) => { if (!open) setReportToken(null); }}
          target={{ type: "TOKEN", contract: reportToken.contractAddress, tokenId: reportToken.tokenId, name: reportToken.metadata?.name ?? undefined }}
        />
      )}
    </>
  );
}
