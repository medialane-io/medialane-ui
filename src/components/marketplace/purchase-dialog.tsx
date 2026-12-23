"use client";

import { UserFacingError } from "../../utils/describe-error.js";
import { PurchasePanel } from "../purchase-panel.js";
import { TransactionDialogStates } from "../transaction-dialog-states.js";
import { successMessages } from "../../utils/success-messages.js";
import { ActionButton } from "../action-button.js";
import { useMarketplaceTransaction } from "../../utils/marketplace/use-marketplace-transaction.js";
import { fulfillOrder } from "../../utils/marketplace/intents.js";
import { createSwapIntent } from "../../utils/marketplace/swap-intent.js";
import { useState } from "react";
import { useRouter } from "../router.js";
import { ShoppingCart, RefreshCw } from "lucide-react";
import { useConfetti } from "../../utils/use-confetti.js";
import { RewardEarned } from "../rewards/reward-earned.js";
import { assetHref as buildAssetHref } from "@medialane/sdk";
import { Button } from "../button.js";
import { MarketplaceDialog } from "./dialog-frame.js";
import { useMedialaneApp } from "../medialane-app.js";
import { useOnOpen } from "../../utils/use-on-open.js";
import type { ApiOrder } from "@medialane/sdk";
import { useImageUrl } from "../../utils/use-image-url.js";
import { useT } from "../../i18n/provider.js";

export interface PurchaseDialogProps {
  order: ApiOrder;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}


export function PurchaseDialog({ order, open, onOpenChange, onSuccess }: PurchaseDialogProps) {
  const t = useT();
  const router = useRouter();
  const { walletAddress, onTopUp, onRequireWallet, connectLabel } = useMedialaneApp();
  const hasWallet = walletAddress !== null;
  const resolveImage = useImageUrl();
  const { phase, busy, txHash, error, retryable, start, reset } = useMarketplaceTransaction();

  const [quantity, setQuantity] = useState(1);
  const [paymentSymbol, setPaymentSymbol] = useState<string | null>(null);

  const is1155 = order.offer?.itemType === "ERC1155";
  const assetName = order.token?.name || `Token #${order.nftTokenId}`;
  const assetImage = resolveImage(order.token?.image);
  const swapFrom = paymentSymbol && paymentSymbol !== order.price?.currency ? paymentSymbol : null;

  const addFunds = onTopUp
    ? () => {
        onOpenChange(false);
        onTopUp();
      }
    : undefined;

  const buy = async (values: { quantity: number; paymentSymbol: string | null }) => {
    await start(async (ctx) => {
      const qty = is1155 ? String(values.quantity) : undefined;

      let swap: Awaited<ReturnType<typeof createSwapIntent>> | undefined;
      if (values.paymentSymbol && order.price?.currency && walletAddress) {
        try {
          swap = await createSwapIntent(ctx.client, {
            sell: values.paymentSymbol,
            buy: order.price.currency,
            amountRaw: ctx.client.purchaseCost(order, values.quantity).total.toString(),
            takerAddress: walletAddress,
          });
        } catch {
          throw new UserFacingError("Price moved before the swap could be prepared — please try again.");
        }
      }

      return fulfillOrder(ctx, {
        orderHash: order.orderHash,
        tokenStandard: order.offer.itemType,
        quantity: qty,
        swap,
      });
    });
  };

  const handleBuyClick = () => {
    if (!hasWallet || !paymentSymbol) return;
    void buy({ quantity, paymentSymbol: swapFrom });
  };

  const isSuccess = phase === "success";
  useConfetti(isSuccess);

  const finish = () => {
    onOpenChange(false);
    onSuccess?.();
  };

  const handleClose = (v: boolean) => {
    if (busy) return;
    if (isSuccess) finish();
    else onOpenChange(v);
  };

  useOnOpen(open, () => {
    reset();
    setQuantity(1);
    setPaymentSymbol(null);
  });

  return (
    <MarketplaceDialog
      open={open}
      onOpenChange={handleClose}
      title={isSuccess ? t("Purchase complete") : busy ? t("Processing purchase") : t("Buy now")}
      description={t("Confirm the purchase.")}
    >
      <TransactionDialogStates
        phase={phase}
        asset={{ name: assetName, image: assetImage }}
        txHash={txHash}
        error={error}
        success={successMessages.purchased({ quantity: is1155 ? quantity : 1 }, t)}
        successActions={[
          {
            label: t("View asset"),
            href: buildAssetHref("STARKNET", order.nftContract, order.nftTokenId),
            onClick: finish,
          },
          { label: t("View portfolio"), onClick: () => { finish(); router.push("/portfolio/assets"); } },
        ]}
        successChildren={<RewardEarned actionType="buy_asset" />}
        errorTitle={t("Purchase failed")}
        errorDescription={t("The purchase did not complete.")}
        onRetry={retryable ? reset : undefined}
        onDone={() => onOpenChange(false)}
      >
        <PurchasePanel
          order={order}
          image={assetImage}
          quantity={quantity}
          onQuantityChange={setQuantity}
          walletAddress={hasWallet ? walletAddress : null}
          payWith={paymentSymbol}
          onPayWithChange={setPaymentSymbol}
          onAddFunds={addFunds}
          error={error}
        >
          {!hasWallet ? (
            <ActionButton
              solid
              className="w-full"
              onClick={() => {
                onOpenChange(false);
                onRequireWallet();
              }}
            >
              {connectLabel ?? t("Connect")}
            </ActionButton>
          ) : error && !retryable ? (
            <Button variant="secondary" className="w-full h-12 text-base font-semibold rounded-[11px]" onClick={() => onOpenChange(false)}>
              {t("Close")}
            </Button>
          ) : (
            <ActionButton solid className="w-full" onClick={handleBuyClick} disabled={!paymentSymbol}>
              {error ? <RefreshCw className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
              {error ? t("Try again") : t("Buy now")}
            </ActionButton>
          )}
        </PurchasePanel>
      </TransactionDialogStates>
    </MarketplaceDialog>
  );
}
