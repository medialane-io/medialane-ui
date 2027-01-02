"use client";

import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import { Inbox, Lock, Sparkles, Ticket } from "lucide-react";
import { assetHref, getService, type ApiCollection, type ApiOrder, type ApiToken, type Chain, type CollectionTokensSort } from "@medialane/sdk";
import Link from "./link.js";
import { AssetCard, AssetCardSkeleton } from "./asset-card.js";
import { detectAssetKind } from "./asset-page.js";
import { CollectionHeader } from "./collection-header.js";
import { CertificateCollectionHero, CertificateCollectionOverview, CertificateRecipients } from "./certificate-collection.js";
import { CollectionFiltersDialog, CollectionActiveFilters } from "./collection-filters-dialog.js";
import { MoreMenu } from "./more-menu.js";
import { EXPLORER_URL } from "../utils/explorer-url.js";
import { CollectionProvenanceTab } from "./collection-provenance-tab.js";
import { ClubOwnerActions } from "./club-owner-actions.js";
import { TransferCollectionOwnership } from "./transfer-collection-ownership.js";
import { HiddenContentBanner } from "./hidden-content-banner.js";
import { ListingCard, ListingCardSkeleton } from "./listing-card.js";
import { ListingCardMenu } from "./listing-card-menu.js";
import { LoadMoreSentinel } from "./load-more-sentinel.js";
import { MakeOfferPicker } from "./make-offer-picker.js";
import { OrderSortControl, sortOrders, type OrderSort } from "./order-sort-control.js";
import { GatedContentHero, GatedContentPanel, type GatedContentState } from "./gated-content.js";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs.js";
import { useMedialaneApp } from "./medialane-app.js";
import { ReportDialog } from "./report-dialog.js";
import { useCollection, useCollectionTokens } from "../utils/use-collections.js";
import { AddToMedialane } from "./add-to-medialane.js";
import { PageContainer } from "./page-container.js";
import { useOrders } from "../utils/use-orders.js";
import { useCollectionProfile } from "../utils/use-profiles.js";
import { useUsdPrices, usdPriceFor } from "../utils/use-usd-prices.js";
import { formatUsd } from "../utils/format.js";
import { isSameAddress } from "../utils/same-address.js";
import { isLivingRenderCollection } from "../data/living-render-collections.js";
import { useT } from "../i18n/provider.js";
import { useFormat } from "../i18n/use-format.js";
import { ActionButton } from "./action-button.js";
import { useMarketActions as useDefaultMarketActions } from "./marketplace/market-actions.js";
import { useGatedContent } from "../utils/use-gated-content.js";
import { CARD_GRID } from "./card-classes.js";
import { isSaleOrder, isOfferOrder, tokenSale } from "../utils/orders.js";

export interface CollectionMarketActions {
  buy: (order: ApiOrder) => void;
  offer: (token: ApiToken) => void;
  dialogs: ReactNode;
}

export interface CollectionPageSlots {
  useMarketActions?: () => CollectionMarketActions;
  useGatedContent?: (contract: string | undefined) => GatedContentState;
  ServiceAction: ComponentType<{ service: string | null | undefined; contractAddress: string }>;
}

const PAGE_SIZE = 24;

const MINT_HREFS: Partial<Record<string, (contract: string) => string>> = {
  "mip-erc721": () => "/launchpad/single-editions",
  "mip-erc1155": (c) => `/launchpad/nfteditions/${c}/mint`,
  "ip-tickets": (c) => `/launchpad/tickets/${c}/mint`,
  "ip-club": (c) => `/launchpad/club/${c}/mint`,
};

export function canTransferCollectionOwnership(collection: ApiCollection): boolean {
  return !!collection.collectionId && collection.standard === "ERC721" && collection.createdAt >= "2026-05-14";
}

function usdFor(order: ApiOrder | undefined, prices: ReturnType<typeof useUsdPrices>): string | null {
  const currency = order?.price?.currency?.toUpperCase();
  const amount = order?.price?.formatted ? parseFloat(order.price.formatted) : NaN;
  const rate = currency ? usdPriceFor(prices, currency) : undefined;
  return rate == null || isNaN(amount) ? null : formatUsd(amount * rate);
}

function EmptyState({ title, body, action }: { title: string; body: string; action?: { href: string; label: string } }) {
  return (
    <div className="py-20 flex flex-col items-center gap-3 text-center">
      <Inbox className="h-10 w-10 text-muted-foreground/40" />
      <p className="text-sm font-medium text-muted-foreground">{title}</p>
      <p className="text-xs text-muted-foreground/70 max-w-xs">{body}</p>
      {action ? (
        <Link href={action.href} className="mt-2 inline-flex items-center gap-1.5 h-9 px-4 rounded-2xl text-sm font-semibold bg-foreground text-background hover:opacity-90 transition">
          <Sparkles className="h-3.5 w-3.5" />
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}

function useCollectionItems(contract: string) {
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<CollectionTokensSort>("recent");
  const [allTokens, setAllTokens] = useState<ApiToken[]>([]);
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>({});
  const { tokens, meta, isLoading } = useCollectionTokens(contract, page, PAGE_SIZE, sort);

  const handleSortChange = (next: CollectionTokensSort) => {
    setSort(next);
    setPage(1);
    setAllTokens([]);
  };

  useEffect(() => {
    if (tokens.length === 0) return;
    setAllTokens((prev) => {
      const ids = new Set(prev.map((t) => `${t.contractAddress}-${t.tokenId}`));
      return page === 1 ? tokens : [...prev, ...tokens.filter((t) => !ids.has(`${t.contractAddress}-${t.tokenId}`))];
    });
  }, [tokens, page]);

  return { meta, isLoading, setPage, sort, handleSortChange, allTokens, selectedFilters, setSelectedFilters };
}

type CollectionItemsState = ReturnType<typeof useCollectionItems>;

function CollectionItems({ items, activeListings, mintHref }: { items: CollectionItemsState; activeListings: ApiOrder[]; mintHref: string | null }) {
  const t = useT();
  const { meta, isLoading, setPage, sort, handleSortChange, allTokens, selectedFilters, setSelectedFilters } = items;
  const usdPrices = useUsdPrices();

  const listingByTokenId = useMemo(() => new Map(activeListings.filter((o) => o.nftTokenId).map((o) => [o.nftTokenId!, o])), [activeListings]);

  const visibleTokens = useMemo(() => {
    const filters = Object.entries(selectedFilters);
    return allTokens.filter((token) => {
      if (filters.length === 0) return true;
      const attrs = Array.isArray(token.metadata?.attributes) ? (token.metadata.attributes as { trait_type?: string; value?: string }[]) : [];
      return filters.every(([traitType, values]) => attrs.some((a) => a.trait_type === traitType && values.includes(String(a.value))));
    });
  }, [allTokens, selectedFilters]);

  if (isLoading && allTokens.length === 0) {
    return <div className={CARD_GRID}>{Array.from({ length: 8 }).map((_, i) => <AssetCardSkeleton key={i} />)}</div>;
  }

  if (allTokens.length === 0) {
    return mintHref ? (
      <EmptyState title={t("Ready for your first NFT")} body={t("NFTs you create in this collection appear here.")} action={{ href: mintHref, label: t("Create your first NFT") }} />
    ) : (
      <EmptyState title={t("No items yet")} body={t("Tokens in this collection will appear here once indexed.")} />
    );
  }

  return (
    <div className="space-y-3">
      <CollectionActiveFilters tokens={allTokens} selected={selectedFilters} onChange={setSelectedFilters} sort={sort} onSortChange={handleSortChange} />
      {visibleTokens.length === 0 ? (
        <EmptyState title={t("No items match these filters")} body={t("Try removing some filters to see more results.")} />
      ) : (
        <div className={CARD_GRID}>
          {visibleTokens.map((t) => {
            const listing =
              tokenSale(t) ?? listingByTokenId.get(t.tokenId);
            return (
              <AssetCard
                key={`${t.contractAddress}-${t.tokenId}`}
                href={assetHref(t.chain as Chain, t.contractAddress, t.tokenId)}
                name={t.metadata?.name || `Token #${t.tokenId}`}
                image={t.metadata?.image}
                animationUrl={t.metadata?.animationUrl}
                live={isLivingRenderCollection(t.chain as Chain, t.contractAddress)}
                price={listing ? { ...listing.price, usdValue: usdFor(listing, usdPrices) } : null}
                fallbackId={t.tokenId}
                indexing={t.metadataStatus === "PENDING" || t.metadataStatus === "FETCHING"}
                archived={t.isArchived}
              />
            );
          })}
        </div>
      )}
      <LoadMoreSentinel hasMore={meta ? allTokens.length < (meta.total ?? 0) : false} isLoading={isLoading} onLoadMore={() => setPage((p) => p + 1)} />
    </div>
  );
}

function OwnerActions({ collection }: { collection: ApiCollection }) {
  const t = useT();
  const service = getService(collection.service)?.id;
  const contract = collection.contractAddress;
  if (service === "ip-tickets") {
    return (
      <ActionButton solid small asChild className="w-fit">
        <Link href={`/launchpad/tickets/${contract}/mint`}>
          <Ticket className="h-3.5 w-3.5" />
          {t("Create tickets")}
        </Link>
      </ActionButton>
    );
  }
  if (service === "ip-club") return <ClubOwnerActions contractAddress={contract} isOwner />;
  return null;
}

export interface CollectionPageProps {
  contract: string;
  slots: CollectionPageSlots;
}

export function CollectionPage({ contract, slots }: CollectionPageProps) {
  const intl = useFormat();
  const t = useT();
  const { walletAddress } = useMedialaneApp();
  const { collection, isLoading: collectionLoading, notFound } = useCollection(contract);
  const { profile } = useCollectionProfile(contract);
  const { useGatedContent: useGated = useGatedContent, useMarketActions = useDefaultMarketActions } = slots;
  const gatedState = useGated(profile?.hasGatedContent ? contract : undefined);
  const market = useMarketActions();
  const { orders, isLoading: ordersLoading } = useOrders({ collection: contract, status: "ACTIVE", sort: "recent", limit: 100 });

  const [reportOpen, setReportOpen] = useState(false);
  const [chosenTab, setActiveTab] = useState<string | null>(null);
  const [marketTab, setMarketTab] = useState<"listings" | "offers">("listings");
  const [listingsSort, setListingsSort] = useState<OrderSort>("recent");
  const [offersSort, setOffersSort] = useState<OrderSort>("recent");
  const usdPrices = useUsdPrices();
  const items = useCollectionItems(contract);

  const activeListings = orders.filter((o) => o.status === "ACTIVE" && isSaleOrder(o));
  const activeBids = orders.filter((o) => o.status === "ACTIVE" && isOfferOrder(o));
  const isOwner = !!collection?.owner && !!walletAddress && isSameAddress(collection.owner, walletAddress);
  const mintHref = isOwner && collection ? MINT_HREFS[getService(collection.service)?.id ?? ""]?.(contract) ?? null : null;
  // Every certificate in a collection is alike: its page shows the certificate itself and who has received it, with no market.
  const kind = collection ? detectAssetKind(collection.service, collection.standard) : null;
  const certificate = kind === "pop" || kind === "passport";
  // A certificate collection opens on its overview; other collections on their assets.
  const activeTab = chosenTab ?? (certificate ? "overview" : "assets");
  const { ServiceAction } = slots;

  const listingGrid = (items: ApiOrder[], sort: OrderSort, buyable: boolean) => (
    <div className={CARD_GRID}>
      {sortOrders(items, sort).map((o) => (
        <ListingCard
          key={o.orderHash}
          order={o}
          onBuy={buyable && !isSameAddress(o.offerer, walletAddress) ? market.buy : undefined}
          usdValue={usdFor(o, usdPrices)}
          overflowMenu={<ListingCardMenu order={o} />}
        />
      ))}
    </div>
  );
  const loadingGrid = <div className={CARD_GRID}>{Array.from({ length: 8 }).map((_, i) => <ListingCardSkeleton key={i} />)}</div>;

  if (notFound) return <PageContainer className="py-24"><AddToMedialane contract={contract} /></PageContainer>;

  return (
    <div className="relative z-0 min-h-screen">
      {(collection as { isHidden?: boolean } | null | undefined)?.isHidden ? <HiddenContentBanner /> : null}

      <div className="px-4 sm:px-6 pt-[var(--ml-page-top,5rem)] pb-6 space-y-4">
        {certificate && collection ? (
          <CertificateCollectionHero collection={collection}>
            <ServiceAction service={collection.service} contractAddress={collection.contractAddress} />
          </CertificateCollectionHero>
        ) : (
          <CollectionHeader collection={collection} loading={collectionLoading}>
            {collection && isOwner ? <OwnerActions collection={collection} /> : null}
            {collection ? <ServiceAction service={collection.service} contractAddress={collection.contractAddress} /> : null}
          </CollectionHeader>
        )}
        {collection && profile ? <GatedContentHero profile={profile} state={gatedState} onViewExclusive={() => setActiveTab("exclusive")} /> : null}
      </div>

      <div className="px-4 sm:px-6 pb-12">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="flex items-center gap-2 pt-3 pb-1">
            <TabsList className="min-w-0 flex-1 justify-start overflow-x-auto sm:flex-none">
              {certificate ? <TabsTrigger value="overview" className="flex-1 sm:flex-none">{t("Overview")}</TabsTrigger> : null}
              <TabsTrigger value="assets" className="flex-1 sm:flex-none">
                {certificate ? t("Certificates") : t("Assets")}{collection?.totalSupply ? ` (${intl.number(collection.totalSupply)})` : ""}
              </TabsTrigger>
              {certificate ? null : (
                <TabsTrigger value="market" className="flex-1 sm:flex-none">
                  {t("Market")}{!ordersLoading && activeListings.length + activeBids.length > 0 && ` (${activeListings.length + activeBids.length})`}
                </TabsTrigger>
              )}
              <TabsTrigger value="provenance" className="flex-1 sm:flex-none">{t("Provenance")}</TabsTrigger>
              {profile?.hasGatedContent ? (
                <TabsTrigger value="exclusive" className="flex-1 sm:flex-none gap-1.5">
                  <Lock className="h-3.5 w-3.5" />
                  {t("Exclusive")}
                </TabsTrigger>
              ) : null}
            </TabsList>
            <div className="ml-auto flex shrink-0 items-center gap-2">
              {activeTab === "assets" && !certificate && items.allTokens.length > 0 ? (
                <CollectionFiltersDialog tokens={items.allTokens} selected={items.selectedFilters} onChange={items.setSelectedFilters} sort={items.sort} onSortChange={items.handleSortChange} chips={false} />
              ) : null}
              {collection ? (
                <MoreMenu
                  explorerHref={`${EXPLORER_URL}/contract/${collection.contractAddress}`}
                  shareTitle={collection.name ?? "Collection"}
                  settingsHref={isOwner ? `/portfolio/collections/${contract}/settings` : undefined}
                  onReport={() => setReportOpen(true)}
                />
              ) : null}
            </div>
          </div>

          {certificate && collection ? (
            <TabsContent value="overview" className="mt-4">
              <CertificateCollectionOverview collection={collection} template={items.allTokens[0] ?? null} />
            </TabsContent>
          ) : null}

          <TabsContent value="assets" className="mt-4">
            {certificate ? (
              <CertificateRecipients
                tokens={items.allTokens}
                isLoading={items.isLoading}
                hasMore={items.meta ? items.allTokens.length < (items.meta.total ?? 0) : false}
                onLoadMore={() => items.setPage((p) => p + 1)}
                empty={<EmptyState title={t("No recipients yet")} body={t("Certificates appear here once issued.")} />}
              />
            ) : collection ? (
              <CollectionItems items={items} activeListings={activeListings} mintHref={mintHref} />
            ) : collectionLoading ? (
              <div className={CARD_GRID}>{Array.from({ length: 8 }).map((_, i) => <AssetCardSkeleton key={i} />)}</div>
            ) : null}
          </TabsContent>

          <TabsContent value="market" className="mt-4">
            <Tabs value={marketTab} onValueChange={(v) => setMarketTab(v as "listings" | "offers")}>
              <TabsList className="h-9">
                <TabsTrigger value="listings" className="text-xs px-3 py-1">
                  {t("Listings")}{!ordersLoading && activeListings.length > 0 && ` (${activeListings.length})`}
                </TabsTrigger>
                <TabsTrigger value="offers" className="text-xs px-3 py-1">
                  {t("Offers")}{!ordersLoading && activeBids.length > 0 && ` (${activeBids.length})`}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="listings" className="mt-4">
                {ordersLoading ? loadingGrid : activeListings.length === 0 ? (
                  <EmptyState title={t("No active listings")} body={t("Listings appear here.")} />
                ) : (
                  <div className="space-y-3">
                    <div className="flex justify-end">
                      <OrderSortControl value={listingsSort} onChange={setListingsSort} />
                    </div>
                    {listingGrid(activeListings, listingsSort, true)}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="offers" className="mt-4">
                <div className="flex justify-end items-center gap-2 mb-3">
                  {!ordersLoading && activeBids.length > 0 ? <OrderSortControl value={offersSort} onChange={setOffersSort} /> : null}
                  <MakeOfferPicker contract={contract} onPick={market.offer} />
                </div>
                {ordersLoading ? loadingGrid : activeBids.length === 0 ? (
                  <EmptyState title={t("No active offers")} body={t("Make the first offer.")} />
                ) : (
                  listingGrid(activeBids, offersSort, false)
                )}
              </TabsContent>
            </Tabs>
          </TabsContent>

          <TabsContent value="provenance" className="mt-4">
            <CollectionProvenanceTab contract={contract} />
          </TabsContent>

          {profile?.hasGatedContent ? (
            <TabsContent value="exclusive" className="mt-4">
              <GatedContentPanel state={gatedState} onBrowseListings={() => { setMarketTab("listings"); setActiveTab("market"); }} />
            </TabsContent>
          ) : null}
        </Tabs>
      </div>

      {collection && isOwner && canTransferCollectionOwnership(collection) ? (
        <div className="flex justify-end px-4 sm:px-6 pb-8">
          <TransferCollectionOwnership collectionId={collection.collectionId!} currentOwner={collection.owner!} collectionName={collection.name} />
        </div>
      ) : null}

      {collection ? (
        <ReportDialog open={reportOpen} onOpenChange={setReportOpen} target={{ type: "COLLECTION", contract: collection.contractAddress, name: collection.name ?? undefined }} />
      ) : null}
      {market.dialogs}
    </div>
  );
}
