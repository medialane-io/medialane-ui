"use client";

import { assetHref, collectionHref } from "@medialane/sdk";
import { Sparkles } from "lucide-react";
import { PageContainer } from "./page-container.js";
import { DiscoverHero } from "./discover-hero.js";
import { DiscoverCollectionsStrip } from "./discover-collections-strip.js";
import { DiscoverActivityStrip } from "./discover-feed-section.js";
import { DiscoverCommunitySection } from "./discover-community-section.js";
import { DiscoverFeatures } from "./discover-features.js";
import { IpTypeNav } from "./ip-type-nav.js";
import { useMedialaneApp } from "./medialane-app.js";
import type { CollectionMarketActions } from "./collection-page.js";
import { useOrders } from "../utils/use-orders.js";
import { useCollections } from "../utils/use-collections.js";
import { usePlatformStats } from "../utils/use-platform-stats.js";
import { isSameAddress } from "../utils/same-address.js";
import { useT } from "../i18n/provider.js";
import { useMarketActions as useDefaultMarketActions } from "./marketplace/market-actions.js";

export interface DiscoverPageProps {
  useMarketActions?: () => CollectionMarketActions;
  heroHeadline?: string;
}

export function DiscoverPage({ useMarketActions = useDefaultMarketActions, heroHeadline }: DiscoverPageProps) {
  const t = useT();
  const { walletAddress } = useMedialaneApp();
  const market = useMarketActions();
  const { stats } = usePlatformStats();
  const { orders: tickerOrders } = useOrders({ status: "ACTIVE", sort: "recent", limit: 14 });
  const { orders: feedOrders, isLoading: feedLoading } = useOrders({ status: "ACTIVE", sort: "recent", limit: 10 });
  const { collections: featured, isLoading: featuredLoading } = useCollections(1, 8, true);
  const { collections, isLoading: collectionsLoading } = useCollections(1, 8);

  return (
    <PageContainer className="space-y-14 sm:space-y-20">
      <div className="space-y-8 sm:space-y-10">
        <DiscoverHero
          stats={stats ?? null}
          orders={tickerOrders}
          headlineText={heroHeadline}
          getTickerHref={(o) => assetHref("STARKNET", o.nftContract, o.nftTokenId)}
        />
        <div className="space-y-14 sm:space-y-20">
          {(featuredLoading || featured.length > 0) && (
            <DiscoverCollectionsStrip
              collections={featured}
              isLoading={featuredLoading}
              getHref={(c) => collectionHref("STARKNET", c.contractAddress)}
              allCollectionsHref="/collections"
              title={t("Featured")}
              icon={<Sparkles />}
            />
          )}
          <DiscoverCollectionsStrip
            collections={collections}
            isLoading={collectionsLoading}
            getHref={(c) => collectionHref("STARKNET", c.contractAddress)}
            allCollectionsHref="/collections"
          />
        </div>
      </div>
      <DiscoverActivityStrip
        orders={feedOrders}
        isLoading={feedLoading}
        marketplaceHref="/marketplace"
        onBuyOrder={market.buy}
        isOwnOrder={(o) => !!walletAddress && !!o.offerer && isSameAddress(o.offerer, walletAddress)}
      />
      <IpTypeNav />
      <DiscoverCommunitySection />
      <DiscoverFeatures />
      {market.dialogs}
    </PageContainer>
  );
}
