"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Archive } from "lucide-react";
import { executeIntent } from "@medialane/sdk/starknet";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./dialog.js";
import { Alert, AlertDescription } from "./alert.js";
import { MarketplaceConfirmStep, MarketplaceDialogHero } from "./marketplace-dialog-primitives.js";
import { TransactionDialogStates } from "./transaction-dialog-states.js";
import { useMedialaneApp } from "./medialane-app.js";
import { readArchiveTarget, type ArchiveTarget } from "../utils/archive-asset.js";
import { invalidatePortfolioCache } from "../utils/portfolio-cache.js";
import { successMessages } from "../utils/success-messages.js";
import { isBusyPhase, useTransaction } from "../utils/use-transaction.js";
import { useT } from "../i18n/provider.js";

type Check = { status: "checking" } | { status: "unsupported" } | { status: "ready" | "archived"; target: ArchiveTarget };

export interface ArchiveAssetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contractAddress: string;
  tokenId: string;
  tokenName?: string;
  tokenImage?: string | null;
  hasActiveListing?: boolean;
  onSuccess?: () => void;
}

export function ArchiveAssetDialog({
  open,
  onOpenChange,
  contractAddress,
  tokenId,
  tokenName,
  tokenImage,
  hasActiveListing = false,
  onSuccess,
}: ArchiveAssetDialogProps) {
  const t = useT();
  const app = useMedialaneApp();
  const tx = useTransaction();
  const [check, setCheck] = useState<Check>({ status: "checking" });
  const busy = isBusyPhase(tx.phase);
  const displayName = tokenName || `Token #${tokenId}`;

  useEffect(() => {
    if (!open) return;
    let alive = true;
    tx.reset();
    setCheck({ status: "checking" });
    void readArchiveTarget(app.getClient().provider, contractAddress, tokenId).then((target) => {
      if (!alive) return;
      setCheck(target ? { status: target.archived ? "archived" : "ready", target } : { status: "unsupported" });
    });
    return () => {
      alive = false;
    };
  }, [open, contractAddress, tokenId]);

  const close = () => {
    tx.reset();
    onOpenChange(false);
  };

  const finish = () => {
    close();
    onSuccess?.();
  };

  const handleClose = (value: boolean) => {
    if (value || busy) return;
    if (tx.phase === "success") finish();
    else close();
  };

  const archive = () => {
    if (check.status !== "ready" || !app.walletAddress) return;
    const { collectionId } = check.target;
    const owner = app.walletAddress;
    void tx.run(async (signer) => {
      const client = app.getClient();
      const intent = await client.createIntent("archive-nft", { owner, collectionId: collectionId.toString(), tokenId });
      await executeIntent(signer, client, intent);
      invalidatePortfolioCache(owner);
    });
  };

  const notice =
    check.status === "archived"
      ? "This asset is already archived."
      : check.status === "unsupported"
        ? "This asset can't be archived."
        : null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-[calc(100%-6px)] sm:max-w-md p-0 overflow-hidden gap-0 rounded-2xl flex flex-col max-h-[92svh]">
        <DialogTitle className="sr-only">{t("Archive {displayName}", { displayName })}</DialogTitle>
        <DialogDescription className="sr-only">{t("Permanently archive this asset onchain.")}</DialogDescription>

        <TransactionDialogStates
          phase={tx.phase}
          asset={{ name: displayName, image: tokenImage }}
          txHash={tx.txHash}
          error={tx.error}
          success={successMessages.archived(t)}
          successActions={[{ label: t("Close"), onClick: finish }]}
          errorTitle={t("Archive failed")}
          errorDescription={t("The transaction could not be completed.")}
          onRetry={tx.retryable ? tx.reset : undefined}
          onDone={close}
        >
          <MarketplaceDialogHero
            tokenImage={tokenImage}
            tokenName={tokenName}
            tokenId={tokenId}
            fallbackIcon={<Archive className="h-12 w-12 text-brand-orange/30" />}
          />
          <div className="px-6 pt-3">
            <p className="font-bold text-lg leading-tight truncate">{displayName}</p>
          </div>
          <MarketplaceConfirmStep
            summary={
              <div className="space-y-3">
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="text-xs">
                    {t("Archiving is permanent.")}
                  </AlertDescription>
                </Alert>
                {hasActiveListing ? (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="text-xs">
                      {t("Cancel the active listing first.")}
                    </AlertDescription>
                  </Alert>
                ) : null}
              </div>
            }
            description={check.status === "checking" ? t("Checking the asset…") : notice ?? t("Archive this asset permanently?")}
            error={tx.error}
            secondaryLabel={t("Cancel")}
            onSecondary={close}
            primaryLabel={t("Archive permanently")}
            primaryVariant="destructive"
            primaryDisabled={check.status !== "ready" || !app.walletAddress}
            onPrimary={archive}
          />
        </TransactionDialogStates>
      </DialogContent>
    </Dialog>
  );
}
