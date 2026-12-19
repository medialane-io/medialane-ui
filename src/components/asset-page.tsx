"use client";

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { ArrowRight, Award } from "lucide-react";
import { assetHref, collectionHref, getDerivativesTerm, getService, resolveRemixPolicy, type ApiActivity, type ApiCollection, type ApiOrder, type ApiToken, type Chain } from "@medialane/sdk";
import { useRouter } from "./router.js";
import { PageContainer } from "./page-container.js";
import { PageBackdrop } from "./media-header.js";
import { AssetHeaderBlock, AssetMediaColumn, AssetOwnerRow } from "./asset-top-sections.js";
import { AssetPublication } from "./asset-publication.js";
import { AssetRelatedList, AssetVideo, VIDEO_EMBED_TRAITS, videoEmbed } from "./asset-video.js";
import { AssetAudio, AUDIO_EMBED_TRAITS, audioEmbed } from "./asset-audio.js";
import { FloatingCommentsButton } from "./floating-comments-button.js";
import { AssetUtilityIcons } from "./asset-utility-icons.js";
import { AssetMarketplacePanel } from "./asset-marketplace-panel.js";
import { AssetOwnersPanel } from "./asset-owners-panel.js";
import { AssetCollectionBar } from "./asset-collection-bar.js";
import { AccountName, ArrivalLine, AssetOriginLine } from "./asset-origin-line.js";
import { CertificateDocument, NonTransferableNote, type CertificateLine } from "./certificate-document.js";
import Link from "./link.js";
import { useAssetOrigin } from "../utils/use-asset-origin.js";
import { AssetOverviewContent } from "./asset-overview-content.js";
import { AssetMarketsTab } from "./asset-markets-tab.js";
import { AssetProvenanceTab } from "./asset-provenance-tab.js";
import { AssetUnavailable } from "./asset-unavailable.js";
import { AddToMedialane } from "./add-to-medialane.js";
import { HiddenContentBanner } from "./hidden-content-banner.js";
import { DropTokenLink } from "./drop/drop-token-link.js";
import { AssetCommentsDialog } from "./asset-comments-dialog.js";
import { ArchivedAssetNotice } from "./archived-asset-notice.js";
import { PopBurnButton } from "./pop-burn-button.js";
import { issuedAt } from "./soulbound-card.js";
import { certificateLabel, detectAssetKind, isRemixable, type AssetKind } from "../utils/token-kind.js";
export { detectAssetKind, type AssetKind };
import { MembershipPanel, TicketPanel, type AssetTypePanelProps } from "./asset-type-panels.js";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs.js";
import { Skeleton } from "./skeleton.js";
import { useMedialaneApp } from "./medialane-app.js";
import { ReportDialog } from "./report-dialog.js";
import { useToken, useTokenBalance, useTokenHistory } from "../utils/use-tokens.js";
import { useCollection, useNearbyCollectionTokens } from "../utils/use-collections.js";
import { useTokenListings } from "../utils/use-orders.js";
import { useTokenRemixes } from "../utils/use-remix-offers.js";
import { useComments } from "../utils/use-comments.js";
import { useAssetMarketState } from "../utils/asset-market-state.js";
import { assetAttributes } from "../utils/asset-attributes.js";
import { externalLink } from "../utils/external-link.js";
import { isLivingRenderCollection } from "../data/living-render-collections.js";
import { EXPLORER_URL } from "../utils/explorer-url.js";
import { profileHref } from "@medialane/sdk";
import { useImageUrl } from "../utils/use-image-url.js";
import { useLocale, useT } from "../i18n/provider.js";
import { formatDate } from "../i18n/format.js";
import { useAssetMarketActions } from "./marketplace/asset-market-actions.js";


export interface AssetMarketContext {
  contract: string;
  tokenId: string;
  tokenName: string;
  tokenImage: string | null;
  tokenStandard: "ERC721" | "ERC1155" | "UNKNOWN";
  activeListings: ApiOrder[];
  quantityOwned?: string;
  mutateListings: () => void;
}

export interface AssetMarketActions {
  isProcessing: boolean;
  buy: (order: ApiOrder) => void;
  list: () => void;
  offer: () => void;
  transfer: () => void;
  cancel: (order: ApiOrder) => void;
  acceptBid: (order: ApiOrder) => void;
  dialogs: ReactNode;
}

interface KindConfig {
  namePrefix: string;
  market: boolean;
  Panel?: ComponentType<AssetTypePanelProps>;
}

const KINDS: Record<AssetKind, KindConfig> = {
  standard: { namePrefix: "Token", market: true },
  edition: { namePrefix: "Edition", market: true },
  ticket: { namePrefix: "Ticket", market: true, Panel: TicketPanel },
  membership: { namePrefix: "Membership", market: true, Panel: MembershipPanel },
  pop: { namePrefix: "Certificate", market: false },
};

const PUBLICATION_TYPES = new Set(["publications", "posts"]);

type TraitList = { trait_type?: string | null; value?: string | number | boolean | null }[];

function traitText(attributes: TraitList, trait: string): string | null {
  const value = attributes.find((a) => a.trait_type === trait)?.value;
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

function publicationAuthor(attributes: TraitList, metadataAuthor?: string | null): string | null {
  return traitText(attributes, "Author") ?? metadataAuthor ?? traitText(attributes, "Creator");
}


export function AssetPageSkeleton() {
  return (
    <PageContainer className="pt-20 pb-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-10 gap-6 items-start">
        <Skeleton className="aspect-square w-full rounded-2xl" />
        <div className="space-y-6">
          <div className="space-y-3">
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-9 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
          <Skeleton className="h-[54px] w-full rounded-2xl" />
          <div className="flex gap-2">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-[46px] flex-1 rounded-xl" />)}
          </div>
          <Skeleton className="h-16 w-full rounded-2xl" />
        </div>
      </div>
    </PageContainer>
  );
}

export interface AssetPageProps {
  contract: string;
  tokenId: string;
  initialToken?: ApiToken | null;
  initialCollection?: ApiCollection | null;
  useMarketActions?: (context: AssetMarketContext) => AssetMarketActions;
}

export function AssetPage({ contract, tokenId, initialToken, initialCollection, useMarketActions = useAssetMarketActions }: AssetPageProps) {
  const { token, isLoading } = useToken(contract, tokenId, initialToken);
  const { collection, isLoading: collectionLoading, notFound: collectionMissing } = useCollection(contract, initialCollection);
  if (isLoading || collectionLoading) return <AssetPageSkeleton />;
  if (!token && collectionMissing) return <PageContainer className="py-24"><AddToMedialane contract={contract} /></PageContainer>;
  if (!token) return <AssetUnavailable />;
  const kind = detectAssetKind(collection?.service, collection?.standard ?? token.standard);
  return <AssetPageView contract={contract} tokenId={tokenId} token={token} collection={collection ?? null} kind={kind} useMarketActions={useMarketActions} />;
}

function AssetPageView({
  contract,
  tokenId,
  token,
  collection,
  kind,
  useMarketActions,
}: {
  contract: string;
  tokenId: string;
  token: ApiToken & { isHidden?: boolean };
  collection: ApiCollection | null;
  kind: AssetKind;
  useMarketActions: NonNullable<AssetPageProps["useMarketActions"]>;
}) {
  const t = useT();
  const locale = useLocale();
  const resolveImage = useImageUrl();
  const config = KINDS[kind];
  const router = useRouter();
  const { walletAddress } = useMedialaneApp();

  const { listings, mutate: mutateListings, isLoading: listingsLoading } = useTokenListings(contract, tokenId);
  const { history } = useTokenHistory(contract, tokenId);
  const { tokens: collectionTokens } = useNearbyCollectionTokens(contract, tokenId);
  const { total: commentTotal } = useComments(contract, tokenId);
  const { total: remixCount } = useTokenRemixes(contract, tokenId);
  const { amount: walletBalance } = useTokenBalance(contract, tokenId, walletAddress);
  const market = useAssetMarketState({ token, collection, listings, history: history as ApiActivity[], walletAddress, walletBalance });
  // The origin comes alone so it shows at once; how the asset reached its owner is a slower read and fills in when it arrives.
  const { origin } = useAssetOrigin({ contractAddress: contract, tokenId });
  const { arrival } = useAssetOrigin(market.isOwner ? { contractAddress: contract, tokenId } : null, { holder: walletAddress });

  const [reportOpen, setReportOpen] = useState(false);
  const [commentOpen, setCommentOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [mainImageLoaded, setMainImageLoaded] = useState(false);

  const name = token.metadata?.name || `${config.namePrefix} #${token.tokenId}`;
  const image = resolveImage(token.metadata?.image);
  const tokenStandard = kind === "standard" || kind === "pop"
    ? ((token.standard ?? collection?.standard ?? "UNKNOWN") as AssetMarketContext["tokenStandard"])
    : "ERC1155";

  const actions = useMarketActions({
    contract,
    tokenId,
    tokenName: name,
    tokenImage: image,
    tokenStandard,
    activeListings: market.activeListings,
    quantityOwned: market.quantityOwned,
    mutateListings,
  });

  const autoActionRef = useRef(false);
  useEffect(() => {
    if (autoActionRef.current || !config.market || !market.isOwner) return;
    const action = new URLSearchParams(window.location.search).get("action");
    if (action === "list") actions.list();
    else if (action === "transfer") actions.transfer();
    else return;
    autoActionRef.current = true;
  }, [config.market, market.isOwner, actions]);

  const { attributes, hasTemplateData, isDisplayAttr, parentContract, parentTokenId } = assetAttributes(token.metadata?.attributes);
  const remixPolicy = resolveRemixPolicy({
    parentNoDerivatives: getDerivativesTerm(token.metadata?.attributes) === "Not Allowed",
    viewerIsParentOwner: market.isOwner,
    dealAvailable: !!getService(collection?.service),
  });
  const remixable = isRemixable(kind, origin?.family);
  const holders = token.balances ?? [];
  const ownerAddress = !market.isERC1155 ? (holders[0]?.owner ?? token.owner ?? null) : null;
  const marketCount = market.activeListings.length + market.activeBids.length;
  const { Panel } = config;

  const postContent = traitText(attributes, "Content");
  const description = token.metadata?.description?.trim() || null;
  const video = (token.metadata?.ipType ?? "").toLowerCase() === "video" ? videoEmbed(attributes) : null;
  const audio = (token.metadata?.ipType ?? "").toLowerCase() === "audio" ? audioEmbed(attributes) : null;
  const isPublication = !!description && PUBLICATION_TYPES.has((token.metadata?.ipType ?? "").toLowerCase());
  const usesMediaColumn = !video && !audio && !isPublication;
  const publisherName = collection?.name ?? contract.slice(0, 8) + "…";
  const overviewAttributes = postContent ? attributes.filter((a) => a.trait_type !== "Content") : attributes;
  const overview = video || audio
    ? assetAttributes(overviewAttributes.filter((a) => !VIDEO_EMBED_TRAITS.has(a.trait_type ?? "") && !AUDIO_EMBED_TRAITS.has(a.trait_type ?? "")))
    : { attributes: overviewAttributes, hasTemplateData, isDisplayAttr };
  const overviewLink = isPublication || video || audio ? null : externalLink(token.metadata?.externalUrl);

  const marketBlock = (
    <>
      {token.isArchived ? <ArchivedAssetNotice /> : null}

      {!token.isArchived && Panel ? <Panel contract={contract} tokenId={tokenId} quantityOwned={market.quantityOwned} /> : null}

      {config.market && !token.isArchived ? (
        <AssetMarketplacePanel
          asset={token}
          compact={isPublication || !!video || !!audio}
          cheapest={market.cheapest}
          usdValue={market.cheapestUsd}
          isOwner={market.isOwner}
          isProcessing={actions.isProcessing}
          isERC1155={market.isERC1155}
          canListMoreEditions={market.canListMoreEditions}
          isMarketLoading={listingsLoading}
          myListing={market.myListing}
          activeBids={market.activeBids}
          remixEnabled={remixable && remixPolicy.canRemixDirect}
          showDealOption={remixable && remixPolicy.showDealOption}
          onCancelClick={actions.cancel}
          onAcceptBid={actions.acceptBid}
          onOpenListing={actions.list}
          onOpenTransfer={actions.transfer}
          onOpenPurchase={actions.buy}
          onOpenOffer={actions.offer}
          onOpenRemix={() => router.push(`/create/remix/${contract}/${tokenId}`)}
        />
      ) : null}

      {market.isERC1155 && holders.length > 0 ? (
        <AssetOwnersPanel balances={holders} total={token.holderCount} editions={Number(token.supply ?? 0)} />
      ) : null}
    </>
  );

  const detailsBlock = (
    <div className="pt-5 space-y-5">
      <AssetOwnerRow ownerAddress={ownerAddress} ownerHref={ownerAddress ? profileHref({ address: ownerAddress }) : undefined} ipType={token.metadata?.ipType} />
      {collection?.service === "drop-collection" ? <DropTokenLink contract={contract} name={collection.name ?? null} /> : null}
      <AssetCollectionBar
        collectionName={publisherName}
        collectionImage={resolveImage(collection?.image)}
        collectionHref={collectionHref("STARKNET", contract)}
        currentTokenId={tokenId}
        siblingTokens={collectionTokens.map((t) => ({
          tokenId: t.tokenId,
          image: resolveImage(t.metadata?.image),
        }))}
        onNavigate={(id) => router.push(assetHref("STARKNET", contract, id))}
        floorPriceRaw={collection?.floorPrice}
      />
      {origin ? <AssetOriginLine origin={origin} arrival={arrival} className="text-sm" /> : null}
      <div className="-ml-3">
        <AssetUtilityIcons
          contractExplorerHref={`${EXPLORER_URL}/contract/${token.contractAddress}`}
          shareTitle={name}
          onReportClick={() => setReportOpen(true)}
        />
      </div>
    </div>
  );

  const comments = (
    <>
      <FloatingCommentsButton onClick={() => setCommentOpen(true)} commentTotal={commentTotal} />
      <AssetCommentsDialog
        open={commentOpen}
        onOpenChange={setCommentOpen}
        contract={contract}
        tokenId={tokenId}
        commentTotal={commentTotal}
      />
      <ReportDialog open={reportOpen} onOpenChange={setReportOpen} target={{ type: "TOKEN", contract: token.contractAddress, tokenId: token.tokenId, name }} />
    </>
  );

  if (kind === "pop") {
    const issuer = origin && origin.family !== "external" ? origin.creator : collection?.owner ?? null;
    const issued = origin?.createdAt ? formatDate(origin.createdAt * 1000, locale, { day: "numeric", month: "short", year: "numeric" }) : issuedAt(history as ApiActivity[], locale);
    const signatures: CertificateLine[] = [];
    if (issuer) signatures.push({ label: t("Issued by"), value: <AccountName address={issuer} link /> });
    if (issued) signatures.push({ label: t("Issued"), value: issued });
    const collectionImage = resolveImage(collection?.image);

    return (
      <div className="relative z-0 min-h-screen">
        {token.isHidden ? <HiddenContentBanner /> : null}
        <PageBackdrop image={image} />

        <PageContainer className="pt-20 pb-8 space-y-6">
          {token.isArchived ? <div className="mx-auto max-w-3xl"><ArchivedAssetNotice /></div> : null}

          <CertificateDocument
            kind={t(certificateLabel(collection?.service ?? token.service))}
            art={{ image, animationUrl: token.metadata?.animationUrl, live: isLivingRenderCollection(token.chain as Chain, token.contractAddress), alt: name }}
            name={name}
            recipient={ownerAddress ? <AccountName address={ownerAddress} link /> : null}
            description={description}
            signatures={signatures}
            footnote={
              <>
                {arrival ? <ArrivalLine arrival={arrival} className="mb-3 text-xs text-muted-foreground" /> : null}
                <NonTransferableNote className="max-w-sm text-left" />
              </>
            }
          />

          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
            <Link href={collectionHref("STARKNET", contract)} className="inline-flex min-w-0 items-center gap-2 rounded-full bg-muted/60 py-1.5 pl-1.5 pr-3 text-sm font-medium transition-colors hover:bg-muted">
              {collectionImage ? <img src={collectionImage} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" /> : <Award className="h-4 w-4 shrink-0 text-brand-purple" aria-hidden />}
              <span className="truncate">{publisherName}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
            <div className="-mr-3">
              <AssetUtilityIcons
                contractExplorerHref={`${EXPLORER_URL}/contract/${token.contractAddress}`}
                shareTitle={name}
                onReportClick={() => setReportOpen(true)}
              />
            </div>
          </div>

          {market.isOwner && !token.isArchived ? (
            <div className="mx-auto max-w-3xl">
              <PopBurnButton collectionAddress={contract} tokenId={tokenId} />
            </div>
          ) : null}

          <Tabs defaultValue="overview" className="mx-auto max-w-3xl pt-2">
            <TabsList>
              <TabsTrigger value="overview">{t("Overview")}</TabsTrigger>
              <TabsTrigger value="provenance">{t("Provenance")} {history.length > 0 && `(${history.length})`}</TabsTrigger>
            </TabsList>
            <TabsContent value="overview">
              <AssetOverviewContent attributes={overview.attributes} hasTemplateData={overview.hasTemplateData} isDisplayAttr={overview.isDisplayAttr} link={overviewLink} rights={false} />
            </TabsContent>
            <TabsContent value="provenance">
              <AssetProvenanceTab history={history as ApiActivity[]} contract={contract} tokenId={tokenId} remixCount={remixCount} />
            </TabsContent>
          </Tabs>
        </PageContainer>

        {comments}
      </div>
    );
  }

  return (
    <div className="relative z-0 min-h-screen">
      {token.isHidden ? <HiddenContentBanner /> : null}
      <PageBackdrop image={usesMediaColumn && !mainImageLoaded ? null : image} />

      <PageContainer className={isPublication ? "pt-20 space-y-8 pb-8 lg:px-16 xl:px-24" : "pt-20 space-y-8 pb-8"}>
        {video ? (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-12 gap-8 items-start">
          <AssetVideo
            name={name}
            embedSrc={video.src}
            embedLabel={video.label}
            description={token.metadata?.description}
            collectionName={publisherName}
            collectionImage={resolveImage(collection?.image)}
            collectionHref={collectionHref("STARKNET", contract)}
            utilities={
              <AssetUtilityIcons
                contractExplorerHref={`${EXPLORER_URL}/contract/${token.contractAddress}`}
                shareTitle={name}
                onReportClick={() => setReportOpen(true)}
              />
            }
          />
          <aside className="space-y-6 min-w-0">
            {marketBlock}
            <AssetOwnerRow ownerAddress={ownerAddress} ownerHref={ownerAddress ? profileHref({ address: ownerAddress }) : undefined} ipType={token.metadata?.ipType ?? "Video"} />
            <AssetRelatedList
              title={publisherName}
              titleHref={collectionHref("STARKNET", contract)}
              items={collectionTokens
                .filter((t) => String(t.tokenId) !== String(tokenId))
                .map((t) => ({
                  tokenId: t.tokenId,
                  name: t.metadata?.name || `${config.namePrefix} #${t.tokenId}`,
                  image: resolveImage(t.metadata?.image),
                  href: assetHref("STARKNET", contract, t.tokenId),
                }))}
            />
          </aside>
        </div>
        ) : audio ? (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-12 gap-8 items-start">
          <AssetAudio
            name={name}
            image={image}
            embedSrc={audio.src}
            embedLabel={audio.label}
            description={token.metadata?.description}
            collectionName={publisherName}
            collectionImage={resolveImage(collection?.image)}
            collectionHref={collectionHref("STARKNET", contract)}
            utilities={
              <AssetUtilityIcons
                contractExplorerHref={`${EXPLORER_URL}/contract/${token.contractAddress}`}
                shareTitle={name}
                onReportClick={() => setReportOpen(true)}
              />
            }
          />
          <aside className="space-y-6 min-w-0">
            {marketBlock}
            <AssetOwnerRow ownerAddress={ownerAddress} ownerHref={ownerAddress ? profileHref({ address: ownerAddress }) : undefined} ipType={token.metadata?.ipType ?? "Audio"} />
            <AssetRelatedList
              title={publisherName}
              titleHref={collectionHref("STARKNET", contract)}
              shape="square"
              items={collectionTokens
                .filter((t) => String(t.tokenId) !== String(tokenId))
                .map((t) => ({
                  tokenId: t.tokenId,
                  name: t.metadata?.name || `${config.namePrefix} #${t.tokenId}`,
                  image: resolveImage(t.metadata?.image),
                  href: assetHref("STARKNET", contract, t.tokenId),
                }))}
            />
          </aside>
        </div>
        ) : isPublication ? (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-20 gap-8 items-start">
          <AssetPublication
            name={name}
            text={description!}
            content={postContent}
            image={image}
            imgError={imgError}
            onImageError={() => setImgError(true)}
            author={publicationAuthor(attributes, token.metadata?.author)}
            externalUrl={token.metadata?.externalUrl}
          />
          <aside className="space-y-6 min-w-0">
            {marketBlock}
            {detailsBlock}
          </aside>
        </div>
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-10 gap-8 items-start">
          <AssetMediaColumn
            image={image}
            imageAlt={name}
            imgError={imgError}
            onImageError={() => setImgError(true)}
            onImageLoad={() => setMainImageLoaded(true)}
            animationUrl={token.metadata?.animationUrl}
            live={isLivingRenderCollection(token.chain as Chain, token.contractAddress)}
            fallback={<div className="aspect-square bg-muted" />}
          />

          <div className="space-y-6">
            <AssetHeaderBlock
              name={name}
              description={token.metadata?.description}
              parent={parentContract && parentTokenId ? { chain: token.chain as Chain, contract: parentContract, tokenId: parentTokenId } : null}
            />

            {marketBlock}

            {detailsBlock}
          </div>
        </div>
        )}

        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">{t("Overview")}</TabsTrigger>
            {config.market ? <TabsTrigger value="markets">{t("Markets")} {marketCount > 0 && `(${marketCount})`}</TabsTrigger> : null}
            <TabsTrigger value="provenance">{t("Provenance")} {history.length > 0 && `(${history.length})`}</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <AssetOverviewContent attributes={overview.attributes} hasTemplateData={overview.hasTemplateData} isDisplayAttr={overview.isDisplayAttr} content={isPublication ? null : postContent} link={overviewLink} />
          </TabsContent>

          {config.market ? (
            <TabsContent value="markets">
              <AssetMarketsTab
                activeListings={market.activeListings}
                activeBids={market.activeBids}
                walletAddress={walletAddress ?? undefined}
                isOwner={market.isOwner}
                isProcessing={actions.isProcessing}
                onBuyClick={actions.buy}
                onCancelClick={actions.cancel}
                onAcceptClick={actions.acceptBid}
              />
            </TabsContent>
          ) : null}

          <TabsContent value="provenance">
            <AssetProvenanceTab
              history={history as ApiActivity[]}
              contract={contract}
              tokenId={tokenId}
              remixCount={remixCount}
            />
          </TabsContent>
        </Tabs>
      </PageContainer>

      {comments}
      {actions.dialogs}
    </div>
  );
}
