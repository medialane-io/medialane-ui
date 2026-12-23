"use client";

import { useDialogClose } from "../use-dialog-close.js";
import { useMarketplaceTransaction } from "./use-marketplace-transaction.js";
import { fulfillOrder } from "./intents.js";
import { orderNftStandard } from "./token-standard.js";
import { useState } from "react";
import { useTokenBalance, hasSufficientBalance } from "../media-wallet/use-erc20-balance.js";
import type { ApiOrder } from "@medialane/sdk";

interface UseAcceptOfferOptions {
  mutateListings: () => void;

  tokenStandard?: string;

  activeListings?: ApiOrder[];
}

export function useAcceptOffer({ mutateListings, tokenStandard, activeListings = [] }: UseAcceptOfferOptions) {
  const tx = useMarketplaceTransaction();

  const [selectedOrder, setSelectedOrder] = useState<ApiOrder | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [warningOpen, setWarningOpen] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<ApiOrder | null>(null);

  const { rawBalance, decimals } = useTokenBalance(selectedOrder?.price.currency ?? null,
    selectedOrder?.offerer ?? null
  );
  const buyerHasFunds = selectedOrder
    ? hasSufficientBalance(rawBalance, selectedOrder.price.formatted ?? "", decimals)
    : null;

  const accept = async (order: ApiOrder) => {
    const ok = await tx.start((ctx) => fulfillOrder(ctx, {
      orderHash: order.orderHash,
      tokenStandard: tokenStandard ?? orderNftStandard(order),
    }));
    if (ok) mutateListings();
  };

  const handleAcceptClick = (order: ApiOrder) => {
    setSelectedOrder(order);
    tx.reset();
    if (activeListings.length > 0) {
      setPendingOrder(order);
      setWarningOpen(true);
      return;
    }
    setConfirmOpen(true);
  };

  const confirmAccept = () => {
    setConfirmOpen(false);
    if (selectedOrder) void accept(selectedOrder);
  };

  const proceedFromWarning = () => {
    setWarningOpen(false);
    if (!pendingOrder) return;
    void accept(pendingOrder);
  };

  const dismissWarning = () => {
    setWarningOpen(false);
    setPendingOrder(null);
    setSelectedOrder(null);
  };

  const { close: dismiss, onOpenChange } = useDialogClose({
    phase: tx.phase,
    onClose: () => {
      tx.reset();
      setSelectedOrder(null);
      setConfirmOpen(false);
      setWarningOpen(false);
      setPendingOrder(null);
    },
  });

  return {
    isOpen: warningOpen || confirmOpen || tx.phase !== "idle",
    selectedOrder,
    buyerHasFunds,
    phase: tx.phase,
    busy: tx.busy,
    txHash: tx.txHash,
    error: tx.error,
    retryable: tx.retryable,
    failedAfterSubmit: tx.failedAfterSubmit,
    handleAcceptClick,
    confirmAccept,
    dismiss,
    onOpenChange,

    warningOpen,
    activeListings,
    proceedFromWarning,
    dismissWarning,
  };
}

export type AcceptOfferHook = ReturnType<typeof useAcceptOffer>;
