"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Tag, Layers, Loader2 } from "lucide-react";
import { assetHref } from "@medialane/sdk";
import { useConfetti } from "../../utils/use-confetti.js";
import { RewardEarned } from "../rewards/reward-earned.js";
import { useMarketplaceTransaction } from "../../utils/marketplace/use-marketplace-transaction.js";
import { createListing } from "../../utils/marketplace/intents.js";
import { useResolvedTokenStandard } from "../../utils/marketplace/use-resolved-token-standard.js";
import { Form } from "../form.js";
import { MarketplaceDialog, DialogErrorAlert, DialogSignInGate, DialogNote } from "./dialog-frame.js";
import { useMedialaneApp } from "../medialane-app.js";
import { useOnOpen } from "../../utils/use-on-open.js";
import { TransactionDialogStates } from "../transaction-dialog-states.js";
import { successMessages } from "../../utils/success-messages.js";
import { ListingAssetSummary } from "../marketplace-dialog-primitives.js";
import { OrderFields } from "../order-fields.js";
import { ActionButton } from "../action-button.js";
import { orderFormSchema, type OrderFormValues } from "../../utils/order-form.js";
import { useDurationOptions } from "../../utils/duration-options.js";
import { useImageUrl } from "../../utils/use-image-url.js";
import { useT } from "../../i18n/index.js";

type FormValues = OrderFormValues;

export interface ListingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assetContract: string;
  tokenId: string;
  tokenName?: string;
  tokenStandard?: "ERC721" | "ERC1155" | "UNKNOWN";
  tokenImage?: string | null;
  quantityOwned?: number;
  /** The dialog is on the asset's own page, so finishing returns to it. */
  onAssetPage?: boolean;
  onSuccess?: () => void;
}

export function ListingDialog({
  open,
  onOpenChange,
  assetContract,
  tokenId,
  tokenName,
  tokenStandard,
  tokenImage: tokenImageRaw,
  quantityOwned,
  onAssetPage,
  onSuccess,
}: ListingDialogProps) {
  const t = useT();
  const durationOptions = useDurationOptions();
  const resolveImage = useImageUrl();
  const tokenImage = resolveImage(tokenImageRaw);
  const { tokenStandard: resolvedStandard, isResolving } = useResolvedTokenStandard(assetContract, tokenStandard);
  const is1155 = resolvedStandard === "ERC1155";
  const { walletAddress } = useMedialaneApp();
  const hasWallet = walletAddress !== null;
  const { phase, busy, txHash, error, retryable, start, reset } = useMarketplaceTransaction();
  const [pendingValues, setPendingValues] = useState<FormValues | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: { price: "", currency: "USDC", durationSeconds: 63072000, amount: "1" },
  });

  const onSubmit = (values: FormValues) => {
    if (!hasWallet) return;
    if (is1155) {
      const qty = parseInt(values.amount ?? "", 10);
      if (!values.amount || isNaN(qty) || qty < 1) {
        form.setError("amount", { message: t("Enter a quantity of at least 1") });
        return;
      }
    }
    setPendingValues(values);
    void start((ctx) => createListing(ctx, {
      assetContract,
      tokenId,
      price: values.price,
      currencySymbol: values.currency,
      durationSeconds: values.durationSeconds,
      tokenStandard: resolvedStandard,
      amount: is1155 ? (values.amount || "1") : undefined,
    }));
  };

  const isSuccess = phase === "success";

  const finish = () => {
    onOpenChange(false);
    onSuccess?.();
  };

  const handleClose = (v: boolean) => {
    if (busy) return;
    if (isSuccess) finish();
    else onOpenChange(v);
  };

  useOnOpen(open, () => { form.reset(); reset(); setPendingValues(null); });

  useConfetti(isSuccess);

  const name = tokenName || `Token #${tokenId}`;
  const listedPrice = `${pendingValues?.price} ${pendingValues?.currency}${is1155 && pendingValues?.amount && pendingValues.amount !== "1" ? ` × ${pendingValues.amount}` : ""}`;

  return (
    <MarketplaceDialog
      open={open}
      onOpenChange={handleClose}
      title={`Sell ${name}`}
      description={t("Set the price and duration.")}
    >
      <TransactionDialogStates
        phase={phase}
        asset={{ name, image: tokenImage }}
        txHash={txHash}
        error={error}
        success={successMessages.listed({ price: listedPrice }, t)}
        successActions={[
          ...(onAssetPage
            ? [{ label: t("Return to asset"), onClick: finish }]
            : [
                { label: t("Close"), onClick: finish },
                { label: t("View asset"), href: assetHref("STARKNET", assetContract, tokenId), onClick: finish },
              ]),
          { label: t("View marketplace"), href: "/marketplace", onClick: finish },
        ]}
        successChildren={<RewardEarned actionType="list_asset" />}
        errorTitle={t("Listing failed")}
        errorDescription={t("The listing did not complete.")}
        onRetry={retryable ? reset : undefined}
        onDone={() => onOpenChange(false)}
      >
        {!hasWallet ? (
          <DialogSignInGate
            title={t("Secure your account to sell")}
            description={t("You need an account to sell assets.")}
          />

        ) : (
          <>
            <ListingAssetSummary
              name={name}
              image={tokenImage}
              fallbackIcon={<Tag className="h-6 w-6 text-brand-blue/40" />}
              badge={is1155 ? (
                <span className="inline-flex items-center gap-1 text-2xs font-semibold px-2 py-0.5 rounded-full border border-brand-purple/40 bg-brand-purple/15 text-brand-purple">
                  <Layers className="h-3 w-3" />
                  {t("Limited Edition NFT")}
                </span>
              ) : undefined}
            />

            <div className="px-5 pb-5 pt-4 overflow-y-auto">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">

                  <OrderFields
                    form={form}
                    durationOptions={durationOptions}
                    busy={busy}
                    priceLabel={is1155 ? "Price per copy" : "Price"}
                    quantity={is1155 ? { owned: quantityOwned } : undefined}
                  />

                  <DialogErrorAlert error={error} />

                  <div className="pt-1 space-y-2">
                    <ActionButton solid className="w-full" type="submit" disabled={busy || isResolving}>
                      {isResolving ? (
                        <><Loader2 className="h-4 w-4 animate-spin" /> {t("Resolving asset…")}</>
                      ) : (
                        <><Tag className="h-4 w-4" /> {t("Sell")}</>
                      )}
                    </ActionButton>
                    <DialogNote>{t("Assets stay in the wallet until the sale.")}</DialogNote>
                  </div>

                </form>
              </Form>
            </div>
          </>
        )}
      </TransactionDialogStates>
    </MarketplaceDialog>
  );
}
