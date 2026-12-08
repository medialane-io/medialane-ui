"use client";

import { useState, type ReactNode } from "react";
import type { ApiToken } from "@medialane/sdk";
import { ImageIcon } from "lucide-react";
import { EmptyOrError } from "./empty-or-error.js";
import { LoadMoreSentinel } from "./load-more-sentinel.js";
import { TokenCard, TokenCardSkeleton } from "./token-card.js";
import { ReportDialog } from "./report-dialog.js";
import { orderUsd } from "../utils/order-usd.js";
import { useUsdPrices } from "../utils/use-usd-prices.js";
import { useOwnedTokens } from "../utils/use-tokens.js";
import { useT } from "../i18n/provider.js";
import { useAssetActions as useDefaultAssetActions } from "./marketplace/portfolio-actions.js";
import { CARD_GRID } from "./card-classes.js";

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
          <div className={CARD_GRID}>
            {Array.from({ length: 10 }).map((_, i) => <TokenCardSkeleton key={i} />)}
          </div>
        }
      >
        <div className={CARD_GRID}>
          {tokens.map((token) => (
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
