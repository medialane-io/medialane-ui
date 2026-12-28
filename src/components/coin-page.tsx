"use client";

import { useEffect, type ReactNode } from "react";
import { ExternalLink, Settings } from "lucide-react";
import { collectionHref, type ApiCoin } from "@medialane/sdk";
import { MAX_TEAM_ALLOCATION_PERCENT } from "@medialane/sdk/starknet";
import Image from "./image.js";
import Link from "./link.js";
import { AddressDisplay } from "./address-display.js";
import { CoinAvatar } from "./coin-row.js";
import { CoinGuarantees } from "./coin-guarantees.js";
import { CreatorChip } from "./creator-chip.js";
import { EmptyOrError } from "./empty-or-error.js";
import { useMedialaneApp } from "./medialane-app.js";
import { PageContainer } from "./page-container.js";
import { useRouter } from "./router.js";
import { ShareButton } from "./share-button.js";
import { Skeleton } from "./skeleton.js";
import { coinKind, coinKindLabel, coinSupply, fdvUsd, formatCoinPrice, type CoinPriceLike } from "../data/coins.js";
import { cn } from "../utils/cn.js";
import { EXPLORER_URL } from "../utils/explorer-url.js";
import { formatUsd, formatUsdPrice } from "../utils/format.js";
import { isSameAddress } from "../utils/same-address.js";
import { useCoin } from "../utils/use-coins.js";
import { useCoinGuarantees } from "../utils/use-coin-guarantees.js";
import { useCoinPrice } from "../utils/use-coin-price.js";
import { useImageUrl } from "../utils/use-image-url.js";
import { useFormat } from "../i18n/use-format.js";
import { useLocale, useT } from "../i18n/provider.js";

export interface CoinPageProps {
  address: string;
  /** Shows a link to the coin's settings to the wallet that created it. */
  settingsHref?: (address: string) => string;
  /** What this app offers to do with the coin, such as trading or sending it. */
  actions?: (coin: ApiCoin, price: CoinPriceLike | null) => ReactNode;
}

export function CoinPage({ address, settingsHref, actions }: CoinPageProps) {
  const router = useRouter();
  const { coin, notFound, error, mutate } = useCoin(address);

  useEffect(() => {
    if (notFound) router.replace(collectionHref("STARKNET", address));
  }, [notFound, address, router]);

  if (coin) return <CoinDetails coin={coin} settingsHref={settingsHref} actions={actions} />;
  if (error) {
    return (
      <PageContainer variant="narrow" className="max-w-3xl">
        <EmptyOrError isLoading={false} error={error} isEmpty={false} onRetry={() => void mutate()} emptyTitle="" />
      </PageContainer>
    );
  }
  return <CoinPageSkeleton />;
}

function CoinDetails({ coin, settingsHref, actions }: Omit<CoinPageProps, "address"> & { coin: ApiCoin }) {
  const t = useT();
  const intl = useFormat();
  const locale = useLocale();
  const { walletAddress } = useMedialaneApp();
  const { price, status, isLoading: priceLoading } = useCoinPrice(coin);
  const { guarantees, isLoading: guaranteesLoading } = useCoinGuarantees(coin.contractAddress);
  const image = useImageUrl()(coin.image);

  const name = coin.name ?? t("Untitled coin");
  const contractUrl = `${EXPLORER_URL}/contract/${coin.contractAddress}`;
  const supply = coinSupply(coin);
  const marketCap = fdvUsd(price, coin);
  const priceUsd = price?.quoteUsdRate != null && price.quoteSymbol !== "USDC" ? formatUsdPrice(price.quotePerCoin * price.quoteUsdRate, locale) : null;

  const stats = [
    { label: t("Total supply"), value: supply != null ? intl.number(supply, { notation: "compact", maximumFractionDigits: 2 }) : null },
    { label: t("Market cap"), value: formatUsd(marketCap, locale) },
    { label: t("Priced in"), value: price?.quoteSymbol ?? null },
  ].filter((stat) => stat.value != null);

  return (
    <div className="relative z-0 min-h-screen">
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        {image && (
          <Image
            src={image}
            alt=""
            aria-hidden
            fill
            sizes="100vw"
            className="absolute inset-0 w-full h-full object-cover opacity-30 scale-110"
            style={{ filter: "blur(60px) saturate(1.5)" }}
            unoptimized
          />
        )}
      </div>

      <PageContainer variant="narrow" className="max-w-3xl space-y-6">
        <div className="flex items-center gap-4">
          <CoinAvatar collection={coin} size={64} />
          <div className="min-w-0">
            <h1 className="truncate text-3xl sm:text-4xl font-bold leading-tight">{name}</h1>
            <div className="mt-1 flex items-center gap-2 flex-wrap">
              {coin.symbol && <span className="rounded-full border border-border/60 bg-muted/60 px-2.5 py-0.5 text-xs">{coin.symbol}</span>}
              <span className="text-xs text-muted-foreground">{coinKindLabel(coinKind(coin.service))}</span>
              {coin.creator && <CreatorChip address={coin.creator} />}
            </div>
            {settingsHref && isSameAddress(walletAddress, coin.creator) && (
              <Link
                href={settingsHref(coin.contractAddress)}
                className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <Settings className="h-3.5 w-3.5" /> {t("Manage coin")}
              </Link>
            )}
          </div>
        </div>

        <Panel className="p-5">
          <p className="mb-1.5 text-2xs text-muted-foreground">{t("Price")}</p>
          {priceLoading ? (
            <Skeleton className="h-9 w-40" />
          ) : price ? (
            <>
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-3xl font-bold tabular-nums text-brand-orange">{formatCoinPrice(price.quotePerCoin)}</span>
                <span className="text-sm text-muted-foreground">{[price.quoteSymbol, coin.symbol].filter(Boolean).join(" / ")}</span>
                {priceUsd && <span className="text-sm text-muted-foreground/70">≈ {priceUsd}</span>}
              </div>
              <p className="mt-2 text-2xs text-muted-foreground/70">{t("Live market price")}</p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              {status === "pre-launch" ? t("Trading opens once liquidity launches.") : t("Price unavailable right now.")}
            </p>
          )}
        </Panel>

        {stats.length > 0 && (
          <div className={cn("grid gap-3", stats.length === 1 ? "grid-cols-1" : stats.length === 2 ? "grid-cols-2" : "grid-cols-3")}>
            {stats.map((stat) => (
              <Panel key={stat.label} className="rounded-xl px-3 py-2.5">
                <p className="mb-1 text-2xs text-muted-foreground">{stat.label}</p>
                <p className="truncate text-base font-bold tabular-nums">{stat.value}</p>
              </Panel>
            ))}
          </div>
        )}

        {(guarantees || guaranteesLoading) && (
          <Panel className="p-5">
            <CoinGuarantees
              data={guarantees}
              isLoading={guaranteesLoading}
              decimals={coin.decimals}
              maxTeamAllocationPercent={MAX_TEAM_ALLOCATION_PERCENT}
              contractUrl={contractUrl}
              liquidityUrl={contractUrl}
              blockUrl={guarantees?.launchedAtBlock != null ? `${EXPLORER_URL}/block/${guarantees.launchedAtBlock}` : undefined}
            />
          </Panel>
        )}

        {actions?.(coin, price)}

        {coin.description && <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">{coin.description}</p>}

        <div className="flex items-center gap-3 pt-1">
          <AddressDisplay address={coin.contractAddress} chars={6} className="text-xs text-muted-foreground/70" />
          <a
            href={contractUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("View on explorer")}
            className="text-muted-foreground/60 hover:text-foreground transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <ShareButton title={name} variant="ghost" size="icon" />
        </div>
      </PageContainer>
    </div>
  );
}

export function CoinPageSkeleton() {
  return (
    <PageContainer variant="narrow" className="max-w-3xl space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="h-16 w-16 rounded-full shrink-0" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
      <Skeleton className="h-28 w-full rounded-2xl" />
      <div className="grid grid-cols-3 gap-3">
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
      </div>
    </PageContainer>
  );
}

function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-2xl border border-border/60 bg-card/70 backdrop-blur-sm", className)}>{children}</div>;
}
