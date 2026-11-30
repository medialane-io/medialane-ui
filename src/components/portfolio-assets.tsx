"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { ApiToken } from "@medialane/sdk";
import { ImageIcon } from "lucide-react";
import { EmptyOrError } from "./empty-or-error.js";
import { LoadMoreSentinel } from "./load-more-sentinel.js";
import { TokenCard, TokenCardSkeleton } from "./token-card.js";
import { ReportDialog } from "./report-dialog.js";
import { orderUsd } from "../utils/order-usd.js";
import { useUsdPrices } from "../utils/use-usd-prices.js";
import { useTokensByOwner } from "../utils/use-tokens.js";
import { useT } from "../i18n/provider.js";
import { useAssetActions as useDefaultAssetActions } from "./marketplace/portfolio-actions.js";

export interface PortfolioAssetActions {
  list: (token: ApiToken) => void;
  transfer: (token: ApiToken) => void;
  cancel: (token: ApiToken) => void;
  archive?: (token: ApiToken) => void;
  dialogs?: ReactNode;
}

export type UsePortfolioAssetActions = (context: { refresh: () => void }) => PortfolioAssetActions;

const PAGE_SIZE = 20;
const GRID = "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4";

function usdFor(token: ApiToken, prices: ReturnType<typeof useUsdPrices>): string | null {
  const order = token.activeOrders?.find((o) => o.offer.itemType === "ERC721" || o.offer.itemType === "ERC1155");
  return orderUsd(order?.price, prices);
}

export function PortfolioAssets({ address, useActions = useDefaultAssetActions }: { address: string; useActions?: UsePortfolioAssetActions }) {
  const t = useT();
  const [page, setPage] = useState(1);
  const [all, setAll] = useState<ApiToken[]>([]);
  const [reportToken, setReportToken] = useState<ApiToken | null>(null);
  const { tokens, meta, isLoading, error, mutate } = useTokensByOwner(address, page, PAGE_SIZE);
  const prices = useUsdPrices();

  useEffect(() => setAll((prev) => (page === 1 ? tokens : [...prev, ...tokens])), [tokens, page]);
  useEffect(() => { setPage(1); setAll([]); }, [address]);

  const actions = useActions({ refresh: () => { setPage(1); setAll([]); void mutate(); } });
  const shown = page === 1 ? tokens : all;
  const hasMore = meta ? (meta.total ?? 0) > shown.length : false;

  return (
    <>
      <EmptyOrError
        isLoading={isLoading && page === 1}
        error={error}
        isEmpty={shown.length === 0 && !isLoading}
        onRetry={() => void mutate()}
        emptyTitle={t("No assets yet")}
        emptyDescription={t("Create your first asset to get started.")}
        emptyCta={{ label: t("Create your first NFT"), href: "/launchpad/single-editions" }}
        emptyIcon={<ImageIcon className="h-7 w-7 text-muted-foreground" />}
        skeletonNode={
          <div className={GRID}>
            {Array.from({ length: 10 }).map((_, i) => <TokenCardSkeleton key={i} />)}
          </div>
        }
      >
        <div className={GRID}>
          {shown.map((token) => (
            <TokenCard
              key={`${token.contractAddress}-${token.tokenId}`}
              token={token}
              isOwner
              usdValue={usdFor(token, prices)}
              onList={actions.list}
              onTransfer={actions.transfer}
              onCancel={actions.cancel}
              onArchive={actions.archive}
              onReport={setReportToken}
            />
          ))}
        </div>
        <LoadMoreSentinel hasMore={hasMore} isLoading={isLoading} onLoadMore={() => setPage((p) => p + 1)} />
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
