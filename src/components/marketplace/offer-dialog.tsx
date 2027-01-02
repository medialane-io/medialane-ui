"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, HandCoins } from "lucide-react";
import { useConfetti } from "../../utils/use-confetti.js";
import { RewardEarned } from "../rewards/reward-earned.js";
import { usdValueFor } from "../../utils/use-usd-prices.js";
import { useMarketplaceTransaction } from "../../utils/marketplace/use-marketplace-transaction.js";
import { makeOffer } from "../../utils/marketplace/intents.js";
import { useResolvedTokenStandard } from "../../utils/marketplace/use-resolved-token-standard.js";
import { Form } from "../form.js";
import { MarketplaceDialog, DialogErrorAlert, DialogSignInGate, DialogNote } from "./dialog-frame.js";
import { useOnOpen } from "../../utils/use-on-open.js";
import { useDialogClose } from "../../utils/use-dialog-close.js";
import { TransactionDialogStates } from "../transaction-dialog-states.js";
import { successMessages } from "../../utils/success-messages.js";
import { ListingAssetSummary } from "../marketplace-dialog-primitives.js";
import { OrderFields } from "../order-fields.js";
import { ActionButton } from "../action-button.js";
import { orderFormSchema, type OrderFormValues } from "../../utils/order-form.js";
import { useDurationOptions } from "../../utils/duration-options.js";
import { useImageUrl } from "../../utils/use-image-url.js";
import { useMedialaneApp } from "../medialane-app.js";
import { useTokenBalance, hasSufficientBalance } from "../../utils/media-wallet/use-erc20-balance.js";
import { useUsdPrices } from "../../utils/use-usd-prices.js";
import { useT } from "../../i18n/index.js";

type FormValues = OrderFormValues;

export interface OfferDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assetContract: string;
  tokenId: string;
  tokenName?: string;
  tokenImage?: string;
  tokenStandard?: "ERC721" | "ERC1155" | "UNKNOWN";
}

export function OfferDialog({
  open,
  onOpenChange,
  assetContract,
  tokenId,
  tokenName,
  tokenImage: tokenImageRaw,
  tokenStandard,
}: OfferDialogProps) {
  const t = useT();
  const durationOptions = useDurationOptions();
  const resolveImage = useImageUrl();
  const tokenImage = resolveImage(tokenImageRaw);
  const { tokenStandard: resolvedStandard } = useResolvedTokenStandard(assetContract, tokenStandard);
  const is1155 = resolvedStandard === "ERC1155";
  const { phase, busy, txHash, error, retryable, start, reset } = useMarketplaceTransaction();
  const [pendingValues, setPendingValues] = useState<FormValues | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: { price: "", currency: "USDC", durationSeconds: 2592000, amount: "1" },
  });

  const { walletAddress } = useMedialaneApp();
  const hasWallet = walletAddress !== null;
  const watchedCurrency = form.watch("currency");
  const watchedPrice = form.watch("price");
  const watchedQty = form.watch("amount");
  const { rawBalance, decimals } = useTokenBalance(open ? watchedCurrency : null,
    open ? walletAddress : null
  );
  const totalRequired = (() => {
    const qty = parseFloat(watchedQty || "1");
    const price = parseFloat(watchedPrice || "0");
    if (isNaN(qty) || isNaN(price) || price <= 0) return "";
    return (qty * price).toFixed(decimals <= 6 ? 6 : 18);
  })();
  const balanceSufficient = hasSufficientBalance(rawBalance, totalRequired, decimals);
  const usdPrices = useUsdPrices();
  const usdEquivalent = usdValueFor(totalRequired || undefined, watchedCurrency, usdPrices);

  const onSubmit = (values: FormValues) => {
    if (!hasWallet) return;
    setPendingValues(values);
    void start((ctx) => makeOffer(ctx, {
      assetContract,
      tokenId,
      price: values.price,
      currencySymbol: values.currency,
      durationSeconds: values.durationSeconds,
      tokenStandard: resolvedStandard,
      quantity: values.amount,
    }));
  };

  const isSuccess = phase === "success";

  const { close, onOpenChange: handleOpenChange } = useDialogClose({ phase, onClose: () => onOpenChange(false) });

  useOnOpen(open, () => { form.reset(); reset(); setPendingValues(null); });

  useConfetti(isSuccess);

  const name = tokenName || `Token #${tokenId}`;

  return (
    <MarketplaceDialog
      open={open}
      busy={busy}
      onOpenChange={handleOpenChange}
      title={`Make an offer on ${name}`}
      description={t("Set the offer price and duration.")}
    >
      <TransactionDialogStates
        phase={phase}
        asset={{ name, image: tokenImage }}
        txHash={txHash}
        error={error}
        success={successMessages.offered({ price: `${pendingValues?.price} ${pendingValues?.currency}` }, t)}
        successChildren={<RewardEarned actionType="make_offer" />}
        errorTitle={t("Offer failed")}
        errorDescription={t("The offer did not complete.")}
        onRetry={retryable ? reset : undefined}
        onDone={close}
      >
        {!hasWallet ? (
          <DialogSignInGate
            title={t("Secure your account to make an offer")}
            description={t("You need an account to place offers.")}
          />
        ) : (
          <>
            <ListingAssetSummary
              name={name}
              image={tokenImage}
              fallbackIcon={<HandCoins className="h-6 w-6 text-brand-blue/40" />}
            />

            <div className="px-6 pb-6 pt-5 [--field-h:3.5rem]">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

                  <OrderFields
                    form={form}
                    durationOptions={durationOptions}
                    busy={busy}
                    priceLabel={is1155 ? t("Price per copy") : t("Offer price")}
                    quantity={is1155 ? {} : undefined}
                  />

                  {usdEquivalent && (
                    <p className="text-xs text-muted-foreground -mt-1">≈ {usdEquivalent}</p>
                  )}

                  {balanceSufficient === false && (
                    <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/8 px-3 py-2.5">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-600 dark:text-amber-400 leading-snug">{t("Payment in {watchedCurrency} is charged only on acceptance.", { watchedCurrency })}</p>
                    </div>
                  )}

                  <DialogErrorAlert error={error} />

                  <div className="space-y-3">
                    <ActionButton ring big className="w-full" type="submit" disabled={busy}>
                      <HandCoins className="h-4 w-4" />
                      {t("Submit offer")}
                    </ActionButton>
                    <DialogNote>{t("Funds are held until the trade settles.")}</DialogNote>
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
