"use client";

import { useEffect, useState } from "react";
import { AlertCircle, GitBranch, Loader2 } from "lucide-react";
import type { ApiCollection, ApiRemixOffer } from "@medialane/sdk";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./dialog.js";
import { Input } from "./input.js";
import { Label } from "./label.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";
import { Alert, AlertDescription } from "./alert.js";
import { TransactionDialogStates } from "./transaction-dialog-states.js";
import { useDialogClose } from "../utils/use-dialog-close.js";
import type { TransactionPhase } from "../utils/use-transaction.js";
import { formatDisplayPrice } from "../utils/format.js";
import { successMessages } from "../utils/success-messages.js";
import { useT } from "../i18n/provider.js";
import { licenseName } from "../data/ip.js";
import { ActionButton } from "./action-button.js";

export interface ApproveMintDialogProps {
  offer: ApiRemixOffer | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collections: ApiCollection[];
  footerNote: string;
  newAssetHref?: string | null;
  tx: {
    phase: TransactionPhase;
    txHash: string | null;
    error: string | null;
    retryable?: boolean;
    reset: () => void;
  };
  onApprove: (collection: ApiCollection, name: string) => void;
}

const keyOf = (c: ApiCollection) => c.collectionId ?? c.contractAddress;

export function ApproveMintDialog({ offer, open, onOpenChange, collections, footerNote, newAssetHref, tx, onApprove }: ApproveMintDialogProps) {
  const t = useT();
  const { phase, txHash, error, retryable = true, reset } = tx;
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [remixName, setRemixName] = useState("");

  const defaultCollection = collections.find((c) => c.contractAddress === offer?.originalContract) ?? collections[0];
  const effectiveKey = selectedKey ?? (defaultCollection ? keyOf(defaultCollection) : null);
  const selected = collections.find((c) => keyOf(c) === effectiveKey);
  const effectiveName = remixName.trim() || `Remix of Token #${offer?.originalTokenId}`;
  const priceDisplay = offer?.price ? `${formatDisplayPrice(offer.price.formatted)} ${offer.price.currency}` : "—";

  const clear = () => {
    setSelectedKey(null);
    setRemixName("");
    reset();
  };

  useEffect(() => {
    if (open) clear();
  }, [open]);

  const { busy, close, onOpenChange: handleOpenChange } = useDialogClose({
    phase,
    onClose: () => {
      clear();
      onOpenChange(false);
    },
  });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent hideClose={busy} className="w-full max-w-sm p-0 overflow-hidden gap-0 flex flex-col max-h-[90svh]">
        <div className="flex items-center gap-2 pr-10 pl-5 py-4 border-b border-border/60">
          <GitBranch className="h-4 w-4 text-primary shrink-0" />
          <DialogTitle className="text-base font-bold">{t("Grant license and create")}</DialogTitle>
        </div>
        <DialogDescription className="sr-only">{t("Create the remix and sell it to the person who asked.")}</DialogDescription>

        <TransactionDialogStates
          phase={phase}
          asset={{ name: effectiveName }}
          statusMessage={t("Creating and listing…")}
          txHash={txHash}
          error={error}
          success={successMessages.licenseGranted({ price: priceDisplay }, t)}
          successActions={[
            { label: t("Close"), onClick: close },
            ...(newAssetHref ? [{ label: t("View new NFT"), href: newAssetHref }] : []),
          ]}
          errorTitle={t("The remix wasn't created")}
          errorDescription={t("The remix did not complete.")}
          onRetry={retryable ? reset : undefined}
          onDone={close}
        >
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            {offer && (
              <div className="panel p-3 text-sm space-y-1">
                <p><span className="text-muted-foreground">{t("License")}</span> {t(licenseName(offer.licenseType))}</p>
                <p><span className="text-muted-foreground">{t("Price")}</span> {priceDisplay}</p>
                {offer.message && <p className="text-muted-foreground italic">&quot;{offer.message}&quot;</p>}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="remix-name">{t("Remix name")}</Label>
              <Input id="remix-name" placeholder={effectiveName} value={remixName} onChange={(e) => setRemixName(e.target.value)} />
            </div>

            <div className="space-y-1.5">
              <Label>{t("Collection")}</Label>
              {collections.length === 0 ? (
                <p className="text-xs text-destructive">{t("No eligible collections.")}</p>
              ) : (
                <Select value={effectiveKey ?? ""} onValueChange={setSelectedKey}>
                  <SelectTrigger>
                    <SelectValue placeholder={t("Select collection")} />
                  </SelectTrigger>
                  <SelectContent>
                    {collections.map((c) => (
                      <SelectItem key={keyOf(c)} value={keyOf(c)}>
                        <span className="flex items-center gap-2">
                          {c.name ?? `${c.contractAddress.slice(0, 14)}…`}
                          {c.standard && <span className="text-2xs tabular-nums text-muted-foreground">{c.standard}</span>}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>

          <div className="px-5 pt-3 pb-5 border-t border-border/60 space-y-3">
            <ActionButton solid onClick={() => { if (selected) onApprove(selected, effectiveName); }} disabled={busy || !selected} className="w-full">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <GitBranch className="h-4 w-4" />}
              {t("Grant license and create")}
            </ActionButton>
            <p className="text-2xs text-center text-muted-foreground">{footerNote}</p>
          </div>
        </TransactionDialogStates>
      </DialogContent>
    </Dialog>
  );
}
