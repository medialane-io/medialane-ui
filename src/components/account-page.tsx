"use client";

import { useState } from "react";
import useSWR from "swr";
import { Activity, Image as ImageIcon, LayoutGrid, ShoppingBag } from "lucide-react";
import type { ApiToken } from "@medialane/sdk";
import { LoadMoreSentinel } from "./load-more-sentinel.js";
import { Skeleton } from "./skeleton.js";
import { PageContainer } from "./page-container.js";
import { PortfolioHeader } from "./portfolio-header.js";
import { PortfolioChipFilter } from "./portfolio-chip-filter.js";
import { HiddenContentBanner } from "./hidden-content-banner.js";
import { TabEmptyState } from "./tab-empty-state.js";
import { TokenCard, TokenCardSkeleton } from "./token-card.js";
import { CollectionCard, CollectionCardSkeleton } from "./collection-card.js";
import { ListingCard, ListingCardSkeleton } from "./listing-card.js";
import { ListingCardMenu } from "./listing-card-menu.js";
import { ActivityTimelineRow } from "./activity-timeline-row.js";
import { MoreMenu } from "./more-menu.js";
import { useMedialaneApp } from "./medialane-app.js";
import { ReportDialog } from "./report-dialog.js";
import type { UsePortfolioAssetActions } from "./portfolio-assets.js";
import type { CollectionMarketActions } from "./collection-page.js";
import { shortenAddress } from "../utils/address.js";
import { EXPLORER_URL } from "../utils/explorer-url.js";
import { isSameAddress } from "../utils/same-address.js";
import { orderUsd } from "../utils/order-usd.js";
import { useMedialaneClient } from "../utils/use-medialane-client.js";
import { useUsdPrices } from "../utils/use-usd-prices.js";
import { useOwnedTokens } from "../utils/use-tokens.js";
import { useCollectionsByOwner } from "../utils/use-collections.js";
import { useUserOrders } from "../utils/use-orders.js";
import { useActivitiesByAddress } from "../utils/use-activities.js";
import { useT } from "../i18n/provider.js";
import { msg } from "../i18n/translate.js";
import { useMarketActions as useDefaultMarketActions } from "./marketplace/market-actions.js";
import { useAssetActions as useDefaultAssetActions } from "./marketplace/portfolio-actions.js";

type TabId = "assets" | "collections" | "listings" | "activity";

const TABS: { key: TabId; label: string }[] = [
  { key: "assets", label: msg("Assets") },
  { key: "collections", label: msg("Collections") },
  { key: "listings", label: msg("Listings") },
  { key: "activity", label: msg("Activity") },
];

const GRID = "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4";
const isNft = (itemType: string) => itemType === "ERC721" || itemType === "ERC1155";

export interface AccountPageProps {
  address: string;
  useAssetActions?: UsePortfolioAssetActions;
  useMarketActions?: () => CollectionMarketActions;
}

export function AccountPage({ address, useAssetActions = useDefaultAssetActions, useMarketActions = useDefaultMarketActions }: AccountPageProps) {
  const t = useT();
  const { walletAddress } = useMedialaneApp();
  const client = useMedialaneClient();
  const prices = useUsdPrices();
  const [activeTab, setActiveTab] = useState<TabId>("assets");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportToken, setReportToken] = useState<ApiToken | null>(null);

  const isOwner = !!walletAddress && isSameAddress(address, walletAddress);

  const { tokens, total, isLoading: tokensLoading, isLoadingMore, hasMore, loadMore, mutate: refreshTokens } = useOwnedTokens(address);
  const { collections, isLoading: collectionsLoading } = useCollectionsByOwner(address);
  const { orders, isLoading: ordersLoading } = useUserOrders(address);
  const { activities, isLoading: activitiesLoading } = useActivitiesByAddress(activeTab === "activity" ? address : null);
  const { data: hidden } = useSWR(`creator-hidden-${address}`, () => client.api.creators.isHidden(address).catch(() => false));
  const actions = useAssetActions({ refresh: () => void refreshTokens() });
  const market = useMarketActions();

  const listings = orders.filter((o) => o.status === "ACTIVE" && isNft(o.offer.itemType));
  const counts: Partial<Record<TabId, number | undefined>> = {
    assets: total ?? undefined,
    collections: collectionsLoading ? undefined : collections.length,
    listings: ordersLoading ? undefined : listings.length,
  };
  const tabs = TABS.map(({ key, label }) => ({ key, label: counts[key] === undefined ? label : `${label} (${counts[key]})` }));

  return (
    <PageContainer className="space-y-8">
      {hidden === true ? <HiddenContentBanner /> : null}

      <PortfolioHeader
        address={address}
        label={t("Account")}
        trailing={
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">Starknet</span>
            <MoreMenu explorerHref={`${EXPLORER_URL}/contract/${address}`} shareTitle={shortenAddress(address)} onReport={() => setReportOpen(true)} />
          </div>
        }
      />

      <PortfolioChipFilter options={tabs} value={activeTab} onChange={(key) => setActiveTab(key as TabId)} showAll={false} />

      {activeTab === "assets" && (
        tokensLoading ? (
          <div className={GRID}>{Array.from({ length: 8 }).map((_, i) => <TokenCardSkeleton key={i} />)}</div>
        ) : tokens.length === 0 ? (
          <TabEmptyState icon={ImageIcon} heading={t("No assets yet")} body={t("NFTs this account owns appear here.")} />
        ) : (
          <>
            <div className={GRID}>
              {tokens.map((t: ApiToken) => {
                const listing = t.activeOrders?.find((o) => isNft(o.offer.itemType));
                return (
                  <TokenCard
                    key={`${t.contractAddress}-${t.tokenId}`}
                    token={t}
                    isOwner={isOwner}
                    usdValue={orderUsd(listing?.price, prices)}
                    onList={isOwner ? actions.list : undefined}
                    onTransfer={isOwner ? actions.transfer : undefined}
                    onCancel={isOwner ? actions.cancel : undefined}
                    onArchive={isOwner ? actions.archive : undefined}
                    onBuy={!isOwner && listing ? () => market.buy(listing) : undefined}
                    onOffer={isOwner ? undefined : market.offer}
                    onReport={setReportToken}
                  />
                );
              })}
            </div>
            <LoadMoreSentinel hasMore={hasMore} isLoading={isLoadingMore} onLoadMore={loadMore} />
          </>
        )
      )}

      {activeTab === "collections" && (
        collectionsLoading ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <CollectionCardSkeleton key={i} />)}</div>
        ) : collections.length === 0 ? (
          <TabEmptyState icon={LayoutGrid} heading={t("No collections yet")} body={t("Collections this account owns appear here.")} />
        ) : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">{collections.map((c) => <CollectionCard key={c.contractAddress} collection={c} />)}</div>
        )
      )}

      {activeTab === "listings" && (
        ordersLoading ? (
          <div className={GRID}>{Array.from({ length: 4 }).map((_, i) => <ListingCardSkeleton key={i} />)}</div>
        ) : listings.length === 0 ? (
          <TabEmptyState icon={ShoppingBag} heading={t("No active listings")} body={t("NFTs this account lists for sale appear here.")} />
        ) : (
          <div className={GRID}>
            {listings.map((o) => <ListingCard key={o.orderHash} order={o} onBuy={isOwner ? undefined : market.buy} usdValue={orderUsd(o.price, prices)} overflowMenu={<ListingCardMenu order={o} />} />)}
          </div>
        )
      )}

      {activeTab === "activity" ? (
        <div className="max-w-2xl">
          {activitiesLoading ? (
            <div className="space-y-5">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10 w-full rounded-xl" />)}</div>
          ) : activities.length === 0 ? (
            <TabEmptyState icon={Activity} heading={t("No activity yet")} body={t("This account's activity appears here as it happens.")} />
          ) : (
            <div>{activities.map((a, i) => <ActivityTimelineRow key={i} event={a} isLast={i === activities.length - 1} />)}</div>
          )}
        </div>
      ) : null}

      {actions.dialogs}
      {market.dialogs}
      {reportToken ? (
        <ReportDialog
          open={!!reportToken}
          onOpenChange={(open) => { if (!open) setReportToken(null); }}
          target={{ type: "TOKEN", contract: reportToken.contractAddress, tokenId: reportToken.tokenId, name: reportToken.metadata?.name ?? undefined }}
        />
      ) : null}
      <ReportDialog open={reportOpen} onOpenChange={setReportOpen} target={{ type: "CREATOR", address, name: shortenAddress(address) }} />
    </PageContainer>
  );
}
