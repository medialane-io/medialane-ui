"use client";

import { useState } from "react";
import { CheckCircle2, KeyRound } from "lucide-react";
import { signRecoveryKeyProof } from "@medialane/sdk/starknet";
import { useT } from "../../i18n/provider.js";
import { msg } from "../../i18n/translate.js";
import { appBackendUrl } from "../../utils/app-client.js";
import type { AppWallet } from "../../utils/app-wallet.js";
import { describeError } from "../../utils/describe-error.js";
import { readRecoveryKey, sealRecoveryKey } from "../../utils/recovery-key.js";
import { AddressDisplay } from "../address-display.js";
import { Button } from "../button.js";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../dialog.js";
import { IconTile } from "../icon-tile.js";
import { MarketplaceConfirmStep, MarketplaceProcessingState } from "../marketplace-dialog-primitives.js";
import { RecoveryKeyInput } from "./recovery-key-input.js";

type Step = "creating-passkey" | "securing";

const STEP_LABEL: Record<Step, string> = {
  "creating-passkey": msg("Creating passkey…"),
  securing: msg("Setting up the wallet…"),
};

const WARNING = msg(
  "Switches to the wallet from this key. Save the current recovery key first, or access to this wallet and its assets may be lost.",
);

export interface RecoverWalletDialogProps {
  wallet: AppWallet;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Switches the signed-in account, and this browser, to the wallet a recovery key opens. */
export function RecoverWalletDialog({ wallet, open, onOpenChange }: RecoverWalletDialogProps) {
  const t = useT();
  const [input, setInput] = useState("");
  const [step, setStep] = useState<Step | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recoveredAddress, setRecoveredAddress] = useState<string | null>(null);

  const key = readRecoveryKey(input);

  const recover = async () => {
    if (!key) return;
    setError(null);
    try {
      setStep("creating-passkey");
      const sealed = await sealRecoveryKey(wallet, key);
      setStep("securing");
      const proof = await signRecoveryKeyProof({ backendUrl: appBackendUrl(), key });
      await wallet.getClient().api.account.recoverWalletWithKey(proof);
      wallet.ownerStore.save(sealed);
      setRecoveredAddress(sealed.address);
    } catch (err) {
      setError(describeError(err).message);
    } finally {
      setStep(null);
    }
  };

  const close = () => {
    if (recoveredAddress) {
      window.location.reload();
      return;
    }
    setError(null);
    setInput("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !step && (next ? onOpenChange(true) : close())}>
      <DialogContent
        className="max-w-[calc(100%-6px)] gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-md"
        onInteractOutside={step ? (e) => e.preventDefault() : undefined}
        onEscapeKeyDown={step ? (e) => e.preventDefault() : undefined}
        {...(step ? { hideClose: true } : {})}
      >
        <DialogTitle className="sr-only">{t("Recover with a key")}</DialogTitle>
        <DialogDescription className="sr-only">
          {recoveredAddress ? t("Account secured with the recovered wallet") : t(WARNING)}
        </DialogDescription>

        {recoveredAddress ? (
          <div className="flex flex-col items-center gap-5 p-6 py-8">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10">
              <CheckCircle2 className="h-9 w-9 text-emerald-500" />
            </div>
            <div className="space-y-1 text-center">
              <p className="text-xl font-bold">{t("Wallet recovered")}</p>
              <p className="text-sm text-muted-foreground">{t("Account secured with the recovered wallet")}</p>
            </div>
            <AddressDisplay address={recoveredAddress} full showCopy className="break-all text-xs" />
            <Button className="h-11 w-full" onClick={close}>
              {t("Continue")}
            </Button>
          </div>
        ) : step ? (
          <MarketplaceProcessingState title={t(STEP_LABEL[step])} />
        ) : (
          <>
            <div className="flex flex-col items-center gap-3 px-6 pt-8">
              <IconTile size="lg">
                <KeyRound />
              </IconTile>
              <p className="text-xl font-bold">{t("Recover with a key")}</p>
            </div>
            <MarketplaceConfirmStep
              summary={
                <div className="space-y-2">
                  <RecoveryKeyInput value={input} onChange={setInput} />
                  {key ? <AddressDisplay address={key.walletAddress} full className="break-all text-xs" /> : null}
                </div>
              }
              description={t(WARNING)}
              error={error ? t(error) : null}
              secondaryLabel={t("Cancel")}
              onSecondary={close}
              primaryLabel={t("Recover wallet")}
              primaryDisabled={!key}
              onPrimary={recover}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
