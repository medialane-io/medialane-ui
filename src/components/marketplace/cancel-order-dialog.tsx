"use client";

import { MarketplaceDialog } from "./dialog-frame.js";
import type { CancelOrderHook } from "../../utils/marketplace/use-cancel-order.js";
import { CancelOrderConfirm } from "../cancel-order-confirm.js";
import { TransactionDialogStates } from "../transaction-dialog-states.js";
import { successMessages } from "../../utils/success-messages.js";
import { useImageUrl } from "../../utils/use-image-url.js";
import { useT } from "../../i18n/index.js";
import { isSaleOrder } from "../../utils/orders.js";

export interface CancelOrderDialogProps {
  hook: CancelOrderHook;

  variant?: "listing" | "offer";

  tokenName?: string | null;

  tokenImage?: string | null;
}

export function CancelOrderDialog({ hook, variant, tokenName, tokenImage }: CancelOrderDialogProps) {
  const resolveImage = useImageUrl();
  const t = useT();
  const { order, phase, txHash, error, retryable, confirm, dismiss } = hook;

  const resolvedVariant: "listing" | "offer" =
    variant ?? (order && isSaleOrder(order) ? "listing" : "offer");

  const handleClose = (v: boolean) => {
    if (!v) dismiss();
  };

  const resolvedName = order?.token?.name ?? tokenName ?? "Asset";

  return (
    <MarketplaceDialog
      open={order !== null}
      onOpenChange={handleClose}
      title={`Cancel ${resolvedVariant} for ${resolvedName}`}
      description={`Confirm to cancel this ${resolvedVariant}.`}
    >
      <TransactionDialogStates
        phase={phase}
        statusMessage={t("Confirming onchain…")}
        txHash={txHash}
        error={error}
        success={successMessages.cancelled({ kind: resolvedVariant }, t)}
        asset={{ name: resolvedName, image: resolveImage(order?.token?.image ?? tokenImage) }}
        errorTitle={`${resolvedVariant === "listing" ? "Listing" : "Offer"} cancellation failed`}
        errorDescription={`The transaction was submitted, but this ${resolvedVariant} could not be cancelled.`}
        onRetry={retryable ? confirm : undefined}
        onDone={dismiss}
      >
        {order && (
          <CancelOrderConfirm
            variant={resolvedVariant}
            name={resolvedName}
            image={resolveImage(order.token?.image ?? tokenImage)}
            price={order.price}
            error={error}
            onKeep={dismiss}
            onConfirm={confirm}
          />
        )}
      </TransactionDialogStates>
    </MarketplaceDialog>
  );
}
