"use client";

import { useState, type ReactNode } from "react";
import type { PortfolioOrderActions } from "../portfolio-orders.js";
import type { ApiOrder, ApiToken } from "@medialane/sdk";
import Image from "next/image";
import { AlertCircle, CheckCircle2, ExternalLink, Loader2, Sparkles } from "lucide-react";
import { Button } from "../button.js";
import { useAcceptOffer } from "../../utils/marketplace/use-accept-offer.js";
import { useCancelOrder } from "../../utils/marketplace/use-cancel-order.js";
import { MarketplaceDialog } from "./dialog-frame.js";
import { AcceptOfferDialog, CancelOrderDialog, CounterOfferDialog, ListingDialog, TransferDialog } from "./lazy-dialogs.js";
import { SUPPORTED_TOKENS } from "@medialane/sdk";
import { EXPLORER_URL } from "../../utils/explorer-url.js";
import { ArchiveAssetDialog } from "../archive-asset-dialog.js";
import { formatDisplayPrice } from "../../utils/format.js";
import { IconTile } from "../icon-tile.js";
import { useDialogClose } from "../../utils/use-dialog-close.js";
import { useMarketplaceTransaction } from "../../utils/marketplace/use-marketplace-transaction.js";
import { fulfillOrder } from "../../utils/marketplace/intents.js";
import { useImageUrl } from "../../utils/use-image-url.js";
import { tokenSale } from "../../utils/orders.js";
import { quantityHeld } from "../../utils/ownership.js";
import { useMedialaneApp } from "../medialane-app.js";
import { useT } from "../../i18n/index.js";

type Context = { refresh: () => void };

function useCancelActions(variant: "listing" | "offer", { refresh }: Context): PortfolioOrderActions {
  const cancel = useCancelOrder({ onSuccess: refresh });
  return {
    isProcessing: cancel.busy,
    cancel: cancel.select,
    dialogs: <CancelOrderDialog hook={cancel} variant={variant} />,
  };
}

export const useListingActions = (context: Context) => useCancelActions("listing", context);
export const useOfferActions = (context: Context) => useCancelActions("offer", context);

export function useReceivedOfferActions({ refresh }: Context): PortfolioOrderActions {
  const resolveImage = useImageUrl();
  const acceptOffer = useAcceptOffer({ mutateListings: refresh });
  const [counterOrder, setCounterOrder] = useState<ApiOrder | null>(null);
  const token = counterOrder ? SUPPORTED_TOKENS.find((t) => t.symbol === counterOrder.price.currency) : undefined;
  return {
    isProcessing: acceptOffer.busy,
    accept: (order) => acceptOffer.handleAcceptClick(order),
    counter: setCounterOrder,
    dialogs: (
      <>
        <AcceptOfferDialog hook={acceptOffer} />
        {counterOrder && (
          <CounterOfferDialog
            open={!!counterOrder}
            onOpenChange={(v) => { if (!v) setCounterOrder(null); }}
            originalOrderHash={counterOrder.orderHash}
            tokenName={counterOrder.token?.name ?? undefined}
            tokenImage={resolveImage(counterOrder.token?.image)}
            tokenId={counterOrder.nftTokenId ?? undefined}
            currentBid={`${formatDisplayPrice(counterOrder.price.formatted)} ${counterOrder.price.currency}`}
            currencySymbol={counterOrder.price.currency ?? ""}
            currencyDecimals={token?.decimals ?? 18}
          />
        )}
      </>
    ),
  };
}

export function useCounterOfferActions({ refresh }: Context): PortfolioOrderActions {
  const t = useT();
  const resolveImage = useImageUrl();
  const tx = useMarketplaceTransaction();
  const [selectedCounter, setSelectedCounter] = useState<ApiOrder | null>(null);

  const resultTxHash = tx.txHash;
  const resultError = tx.error;

  const handleAccept = (counter: ApiOrder) => {
    setSelectedCounter(counter);
    void tx.start((ctx) => fulfillOrder(ctx, {
      orderHash: counter.orderHash,
      tokenStandard: counter.consideration.itemType,
    })).then(() => refresh());
  };

  const { close: dismissResult, onOpenChange } = useDialogClose({
    phase: tx.phase,
    onClose: () => {
      tx.reset();
      setSelectedCounter(null);
    },
  });

  const counterDisplayName =
    selectedCounter?.token?.name || `#${selectedCounter?.nftTokenId ?? ""}`;
  const counterImage = resolveImage(selectedCounter?.token?.image);

  return {
    isProcessing: tx.busy,
    accept: handleAccept,
    dialogs: (
          <MarketplaceDialog
            open={tx.phase !== "idle"}
            busy={tx.busy}
            onOpenChange={onOpenChange}
            title={t("Counter-offer accept")}
            description={t("On-chain status for the counter-offer you accepted.")}
          >
            <div className="flex flex-col items-center gap-3 pt-6 px-6">
              <div className="relative h-24 w-24 rounded-xl overflow-hidden border border-border bg-muted">
                {counterImage && (
                  <Image
                    src={counterImage}
                    alt={counterDisplayName}
                    fill
                    unoptimized
                    sizes="96px"
                    className="object-cover"
                  />
                )}
                {tx.phase === "success" && (
                  <div className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full bg-background flex items-center justify-center">
                    <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                  </div>
                )}
              </div>
              <p className="font-semibold text-base text-center truncate w-full">
                {counterDisplayName}
              </p>
            </div>

            {tx.busy && (
              <div className="flex flex-col items-center gap-4 p-6 pt-3">
                <Loader2 className="h-7 w-7 animate-spin text-primary" />
                <div className="text-center space-y-1">
                  <p className="font-semibold">{t("Confirming onchain…")}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("Keep this window open until it finishes.")}
                  </p>
                </div>
              </div>
            )}

            {tx.phase === "success" && (
              <div className="flex flex-col items-center gap-4 p-6 pt-3">
                <div className="text-center space-y-1">
                  <p className="font-bold text-lg flex items-center justify-center gap-1.5">
                    {t("Counter-offer accepted")}
                    <Sparkles className="h-4 w-4 text-brand-orange" />
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("The token is now yours.")}
                  </p>
                </div>
                {resultTxHash && (
                  <a
                    href={`${EXPLORER_URL}/tx/${resultTxHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors tabular-nums"
                  >
                    {resultTxHash.slice(0, 10)}…{resultTxHash.slice(-8)}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                <Button className="w-full h-11" onClick={dismissResult}>
                  {t("Close")}
                </Button>
              </div>
            )}

            {tx.phase === "error" && (
              <div className="flex flex-col items-center gap-4 p-6 pt-3">
                <IconTile destructive>
                  <AlertCircle />
                </IconTile>
                <div className="text-center space-y-1">
                  <p className="font-bold text-base">{t("Accept failed")}</p>
                  <p className="text-sm text-muted-foreground">{resultError}</p>
                </div>
                <Button variant="soft" className="w-full h-11" onClick={dismissResult}>
                  {t("Close")}
                </Button>
              </div>
            )}
          </MarketplaceDialog>
    ),
  };
}

/** Owner actions on assets, as the account and creator pages use them on their cards. */
export interface PortfolioAssetActions {
  list: (token: ApiToken) => void;
  transfer: (token: ApiToken) => void;
  /** Stops the sale of the token: the order given, or its listing. */
  cancel: (token: ApiToken, order?: ApiOrder) => void;
  archive?: (token: ApiToken) => void;
  dialogs?: ReactNode;
}

export type UsePortfolioAssetActions = (context: { refresh: () => void }) => PortfolioAssetActions;

/** The token's standard when the API knows it; otherwise the dialog reads it from the collection. */
const standardOf = (token: ApiToken) => (token.standard === "ERC721" || token.standard === "ERC1155" ? token.standard : undefined);

export function useAssetActions({ refresh }: Context): PortfolioAssetActions {
  const { walletAddress } = useMedialaneApp();
  const [selectedToken, setSelectedToken] = useState<ApiToken | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [transferToken, setTransferToken] = useState<ApiToken | null>(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const [archiveToken, setArchiveToken] = useState<ApiToken | null>(null);
  const [cancelToken, setCancelToken] = useState<ApiToken | null>(null);
  const cancelListing = useCancelOrder({ onSuccess: refresh });
  const handleSuccess = refresh;

  return {
    list: (token) => { setSelectedToken(token); setListOpen(true); },
    transfer: (token) => { setTransferToken(token); setTransferOpen(true); },
    archive: setArchiveToken,
    cancel: (token, order) => {
      const listing = order ?? tokenSale(token, walletAddress);
      if (!listing) return;
      setCancelToken(token);
      cancelListing.select(listing);
    },
    dialogs: (
      <>
        {selectedToken && (
          <ListingDialog
            open={listOpen}
            onOpenChange={(v) => {
              setListOpen(v);
              if (!v) setSelectedToken(null);
            }}
            assetContract={selectedToken.contractAddress}
            tokenId={selectedToken.tokenId}
            tokenName={selectedToken.metadata?.name ?? undefined}
            tokenImage={selectedToken.metadata?.image ?? null}
            tokenStandard={standardOf(selectedToken)}
            quantityOwned={quantityHeld(selectedToken, walletAddress)}
            onSuccess={handleSuccess}
          />
        )}

        <CancelOrderDialog
          hook={cancelListing}
          variant="listing"
          tokenName={cancelToken?.metadata?.name}
          tokenImage={cancelToken?.metadata?.image}
        />

        {transferToken && (
          <TransferDialog
            open={transferOpen}
            onOpenChange={(v) => {
              setTransferOpen(v);
              if (!v) setTransferToken(null);
            }}
            contractAddress={transferToken.contractAddress}
            tokenId={transferToken.tokenId}
            tokenName={transferToken.metadata?.name ?? undefined}
            tokenImage={transferToken.metadata?.image ?? null}
            hasActiveListing={!!tokenSale(transferToken, walletAddress)}
            tokenStandard={standardOf(transferToken)}
            onSuccess={handleSuccess}
          />
        )}
        {archiveToken && (
          <ArchiveAssetDialog
            open
            onOpenChange={(open) => { if (!open) setArchiveToken(null); }}
            contractAddress={archiveToken.contractAddress}
            tokenId={archiveToken.tokenId}
            tokenName={archiveToken.metadata?.name ?? undefined}
            tokenImage={archiveToken.metadata?.image ?? null}
            hasActiveListing={!!tokenSale(archiveToken, walletAddress)}
            onSuccess={handleSuccess}
          />
        )}
      </>
    ),
  };
}
