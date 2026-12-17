"use client";

import type { ReactNode } from "react";
import type { ApiToken, Chain } from "@medialane/sdk";
import { assetHref as buildAssetHref } from "@medialane/sdk";
import type { AssetFamily, AssetOrigin } from "@medialane/sdk/starknet";
import Link from "./link.js";
import { AnimatedTokenMedia } from "./animated-token-media.js";
import { AssetOriginLine, originShown } from "./asset-origin-line.js";
import { useMedialaneApp } from "./medialane-app.js";
import { isLivingRenderCollection } from "../data/living-render-collections.js";
import { tokenKind, type AssetKind } from "../utils/token-kind.js";
import { useImageUrl } from "../utils/use-image-url.js";
import { useT } from "../i18n/provider.js";
import { useFormat } from "../i18n/use-format.js";
import { cn } from "../utils/cn.js";

/** What the card looks like: the thing the asset is. */
export type PortfolioCardKind = "artwork" | "credential" | "ticket" | "membership" | "license";

const BY_FAMILY: Partial<Record<AssetFamily, PortfolioCardKind>> = { pop: "credential", ticket: "ticket", membership: "membership", license: "license" };
const BY_KIND: Partial<Record<AssetKind, PortfolioCardKind>> = { pop: "credential", ticket: "ticket", membership: "membership" };

/** The chain's family when the origin is known; otherwise the collection's service. */
export function portfolioCardKind(token: ApiToken, origin: AssetOrigin | null): PortfolioCardKind {
  return (origin && BY_FAMILY[origin.family]) || BY_KIND[tokenKind(token)] || "artwork";
}

export interface PortfolioAssetCardProps {
  token: ApiToken;
  origin: AssetOrigin | null;
  /** Smaller type and padding on phones, for the two-to-a-row grid. */
  compact?: boolean;
}

interface Face {
  token: ApiToken;
  origin: AssetOrigin | null;
  name: string;
  media: ReactNode;
  /** Who created or issued it, or the collection name; `className` sets its colour. */
  line: (className?: string) => ReactNode;
  status: string | null;
  compact: boolean;
}

/** An owned asset shown as what it is: an artwork, a certificate, a ticket, a membership pass or a license. The whole card opens the asset. */
export function PortfolioAssetCard({ token, origin, compact = false }: PortfolioAssetCardProps) {
  const t = useT();
  const resolveImage = useImageUrl();
  const { walletAddress } = useMedialaneApp();
  const chain = token.chain.toUpperCase() as Chain;
  const name = token.metadata?.name || `Token #${token.tokenId}`;
  const kind = portfolioCardKind(token, origin);
  const indexing = token.metadataStatus === "PENDING" || token.metadataStatus === "FETCHING";
  const status = token.isArchived ? t("Archived") : indexing ? t("Indexing…") : null;

  const media = (
    <AnimatedTokenMedia
      image={resolveImage(token.metadata?.image, { width: 640 })}
      animationUrl={token.metadata?.animationUrl ?? null}
      live={isLivingRenderCollection(chain, token.contractAddress)}
      alt={name}
      mode="fill"
      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
      className="object-cover"
      fallback={<div className="absolute inset-0 bg-muted" />}
    />
  );
  const withOrigin = !!origin && originShown(origin, walletAddress);
  const collection = origin?.collection.name || null;
  const line = (className?: string) =>
    withOrigin ? (
      <AssetOriginLine origin={origin} links={false} className={className} />
    ) : collection ? (
      <p className={cn("text-xs text-muted-foreground", className)}>{collection}</p>
    ) : null;
  const face: Face = { token, origin, name, media, line, status, compact };

  return (
    <Link
      href={buildAssetHref(chain, token.contractAddress, token.tokenId)}
      data-card={kind}
      className="relative block aspect-[4/5] min-w-0 overflow-hidden rounded-[1.25rem] bg-card ring-1 ring-border/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {kind === "credential" ? <Credential {...face} /> : kind === "ticket" ? <Ticket {...face} /> : kind === "membership" ? <Membership {...face} /> : kind === "license" ? <License {...face} /> : <Artwork {...face} />}
    </Link>
  );
}

function Status({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("rounded-full bg-background/90 px-2.5 py-0.5 text-xs font-medium text-foreground", className)}>{children}</span>;
}

/** Text on a shaded picture: light in both themes. */
const ON_PICTURE = "text-white/75 [&_span]:text-white";

const title = (compact: boolean) => cn("font-display font-semibold leading-tight", compact ? "text-sm sm:text-lg" : "text-lg");

/** The picture is the card; its name and origin sit on it. */
function Artwork({ name, media, line, status, compact }: Face) {
  return (
    <>
      {media}
      {status && <Status className="absolute left-3 top-3">{status}</Status>}
      <div className={cn("absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent text-white", compact ? "px-3 pb-3 pt-12 sm:px-4 sm:pb-4 sm:pt-20" : "px-4 pb-4 pt-20")}>
        <h3 className={cn(title(compact), "line-clamp-2")}>{name}</h3>
        <div className="mt-1 [&_p]:truncate">{line(ON_PICTURE)}</div>
      </div>
    </>
  );
}

/** A certificate: a framed sheet with the emblem as its seal, the title and who issued it. */
function Credential({ token, name, media, line, status, compact }: Face) {
  const t = useT();
  return (
    <div className={cn("absolute inset-0", compact ? "p-1.5 sm:p-2.5" : "p-2.5")}>
      <div className={cn("flex h-full flex-col items-center rounded-[0.9rem] border border-border text-center", compact ? "px-2.5 py-3 sm:px-5 sm:py-6" : "px-5 py-6")}>
        <p className="text-xs font-medium text-muted-foreground">{token.service === "certificate-emission" ? t("Certificate") : t("Credential")}</p>
        <div className={cn("relative my-auto aspect-square shrink-0 overflow-hidden rounded-full ring-2 ring-brand-orange/70 ring-offset-2 ring-offset-card", compact ? "w-[36%] sm:w-[42%]" : "w-[42%]")}>{media}</div>
        <h3 className={cn(title(compact), "line-clamp-2")}>{name}</h3>
        <div className={cn("w-full [&_p]:truncate", compact ? "mt-1 sm:mt-2" : "mt-2")}>{line()}</div>
        {status && <Status className="mt-2 bg-muted">{status}</Status>}
      </div>
    </div>
  );
}

/** A ticket stub: the event's picture, a torn line, and the day of the event beside its name. */
function Ticket({ origin, name, media, line, status, compact }: Face) {
  const format = useFormat();
  const start = origin?.window?.start ?? null;
  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="relative min-h-0 flex-[2]">
        {media}
        {status && <Status className="absolute left-3 top-3">{status}</Status>}
      </div>
      <div aria-hidden className="relative border-t-2 border-dashed border-border">
        <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-background" />
        <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-background" />
      </div>
      <div className={cn("flex min-h-0 flex-1 items-center", compact ? "gap-2.5 px-3 sm:gap-4 sm:px-5" : "gap-4 px-5")}>
        {start !== null && (
          <>
            <div className="shrink-0 text-center">
              <p data-event-day className={cn("font-display font-bold leading-none tabular-nums", compact ? "text-2xl sm:text-4xl" : "text-4xl")}>
                {format.date(start * 1000, { day: "numeric" })}
              </p>
              <p data-event-month className="mt-1 text-xs font-medium text-muted-foreground">
                {format.date(start * 1000, { month: "short" })}
              </p>
            </div>
            <div aria-hidden className="h-10 w-px shrink-0 bg-border" />
          </>
        )}
        <div className="min-w-0">
          <h3 className={cn(title(compact), "line-clamp-2")}>{name}</h3>
          <div className="mt-1 [&_p]:truncate">{line()}</div>
        </div>
      </div>
    </div>
  );
}

/** A membership pass: the community's picture under a shade, its name at the top and how long the pass is valid at the bottom. */
function Membership({ origin, name, media, line, status, compact }: Face) {
  const t = useT();
  const format = useFormat();
  const end = origin?.window?.end ?? null;
  return (
    <>
      {media}
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/15 to-black/80" />
      <div className={cn("absolute inset-0 flex flex-col justify-between text-white", compact ? "p-3 sm:p-4" : "p-4")}>
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 truncate text-sm font-semibold">{origin?.collection.name ?? ""}</p>
          {status ? (
            <Status className="shrink-0">{status}</Status>
          ) : (
            <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ring-white/30">{t("Membership")}</span>
          )}
        </div>
        <div>
          <h3 className={cn(title(compact), "line-clamp-2")}>{name}</h3>
          {end !== null ? (
            <p className="mt-1 text-xs text-white/75">
              {t("Valid until")} <span className="font-medium text-white">{format.date(end * 1000, { day: "numeric", month: "short", year: "numeric" })}</span>
            </p>
          ) : (
            <div className="mt-1 [&_p]:truncate">{line(ON_PICTURE)}</div>
          )}
        </div>
      </div>
    </>
  );
}

/** A license: a sheet with the licensed work as a thumbnail, who granted it and when it expires. */
function License({ origin, name, media, line, status, compact }: Face) {
  const t = useT();
  const format = useFormat();
  const expires = origin?.license?.expiresAt ?? null;
  return (
    <div className={cn("absolute inset-0 flex flex-col", compact ? "p-3 sm:p-5" : "p-5")}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-medium text-muted-foreground">{t("License")}</p>
          {status && <Status className="bg-muted">{status}</Status>}
        </div>
        <div className={cn("relative shrink-0 overflow-hidden rounded-lg ring-1 ring-border", compact ? "h-10 w-10 sm:h-14 sm:w-14" : "h-14 w-14")}>{media}</div>
      </div>
      <h3 className={cn(title(compact), "mt-3", compact ? "line-clamp-2 sm:line-clamp-3" : "line-clamp-3")}>{name}</h3>
      <div className="mt-2 [&_p]:line-clamp-2">{line()}</div>
      {expires !== null && (
        <div className="mt-auto border-t border-border pt-3 text-xs">
          <p className="text-muted-foreground">{t("Expires")}</p>
          <p className="mt-0.5 font-medium">{format.date(expires * 1000, { day: "numeric", month: "short", year: "numeric" })}</p>
        </div>
      )}
    </div>
  );
}

export function PortfolioAssetCardSkeleton() {
  return <div className="aspect-[4/5] w-full animate-pulse rounded-[1.25rem] bg-foreground/[0.05]" />;
}
