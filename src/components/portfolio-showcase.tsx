"use client";

import type { ApiToken, Chain } from "@medialane/sdk";
import { assetHref as buildAssetHref } from "@medialane/sdk";
import type { AssetOrigin } from "@medialane/sdk/starknet";
import { Download } from "lucide-react";
import Link from "./link.js";
import { AnimatedTokenMedia } from "./animated-token-media.js";
import { AssetOriginLine } from "./asset-origin-line.js";
import { SoulboundBadge } from "./soulbound-card.js";
import { TokenActions, type TokenActionsProps } from "./token-card.js";
import { isLivingRenderCollection } from "../data/living-render-collections.js";
import { ASSET_KIND_LABEL, isSoulbound, tokenKind } from "../utils/token-kind.js";
import { useImageUrl } from "../utils/use-image-url.js";
import { originKey } from "../utils/use-asset-origin.js";
import { useT } from "../i18n/provider.js";

type ShowcaseHandlers = Omit<TokenActionsProps, "token" | "isOwner" | "origin">;

/** A few owned assets, each with room for its image, origin and description. */
export function PortfolioShowcase({ tokens, origins, ...handlers }: { tokens: ApiToken[]; origins: ReadonlyMap<string, AssetOrigin> } & ShowcaseHandlers) {
  return (
    <ul className="space-y-4">
      {tokens.map((token) => (
        <ShowcaseRow key={`${token.contractAddress}-${token.tokenId}`} token={token} origin={origins.get(originKey(token)) ?? null} {...handlers} />
      ))}
    </ul>
  );
}

function ShowcaseRow({ token, origin, ...handlers }: { token: ApiToken; origin: AssetOrigin | null } & ShowcaseHandlers) {
  const t = useT();
  const resolveImage = useImageUrl();
  const chain = token.chain.toUpperCase() as Chain;
  const href = buildAssetHref(chain, token.contractAddress, token.tokenId);
  const name = token.metadata?.name || `Token #${token.tokenId}`;
  const description = token.metadata?.description;
  const image = resolveImage(token.metadata?.image, { width: 640 });
  const original = token.metadata?.image ? resolveImage(token.metadata.image) : null;

  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-border/60 bg-card p-4 sm:flex-row sm:p-5">
      <Link href={href} className="relative aspect-square w-full shrink-0 overflow-hidden rounded-xl bg-foreground/[0.04] sm:w-56 md:w-80">
        <AnimatedTokenMedia
          image={image}
          animationUrl={token.metadata?.animationUrl ?? null}
          live={isLivingRenderCollection(chain, token.contractAddress)}
          alt={name}
          mode="fill"
          sizes="(max-width: 640px) 100vw, 320px"
          className="object-cover"
          fallback={<div className="absolute inset-0 bg-muted" />}
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t(ASSET_KIND_LABEL[tokenKind(token)])}</p>
        <Link href={href} className="hover:underline">
          <h3 className="text-xl font-bold leading-snug">{name}</h3>
        </Link>
        {isSoulbound(token) && <SoulboundBadge />}
        {origin && <AssetOriginLine origin={origin} className="text-sm" />}
        {description && <p className="line-clamp-3 whitespace-pre-line text-sm text-muted-foreground">{description}</p>}
        <div className="mt-auto flex items-center gap-1.5 pt-2 sm:max-w-sm">
          <TokenActions token={token} isOwner origin={origin} {...handlers} />
        </div>
        {original && (
          <a href={original} download target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
            <Download className="h-3.5 w-3.5" aria-hidden />
            {t("Download")}
          </a>
        )}
      </div>
    </li>
  );
}
