"use client";

import { lazy, Suspense, type ComponentProps, type ComponentType } from "react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function lazyDialog<C extends ComponentType<any>>(load: () => Promise<C>) {
  const Lazy = lazy(async () => ({ default: await load() }));
  return function LazyDialog(props: ComponentProps<C>) {
    return (
      <Suspense fallback={null}>
        <Lazy {...props} />
      </Suspense>
    );
  };
}

export const PurchaseDialog = lazyDialog(() => import("./purchase-dialog.js").then((m) => m.PurchaseDialog));
export const OfferDialog = lazyDialog(() => import("./offer-dialog.js").then((m) => m.OfferDialog));
export const ListingDialog = lazyDialog(() => import("./listing-dialog.js").then((m) => m.ListingDialog));
export const TransferDialog = lazyDialog(() => import("./transfer-asset-dialog.js").then((m) => m.TransferAssetDialog));
export const AcceptOfferDialog = lazyDialog(() => import("./accept-offer-dialog.js").then((m) => m.AcceptOfferDialog));
export const CancelOrderDialog = lazyDialog(() => import("./cancel-order-dialog.js").then((m) => m.CancelOrderDialog));
export const CounterOfferDialog = lazyDialog(() => import("./counter-offer-dialog.js").then((m) => m.CounterOfferDialog));
