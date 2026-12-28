"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { normalizeWalletAddress } from "@medialane/sdk/starknet";
import { useT } from "../../i18n/provider.js";
import type { AppWallet } from "../../utils/app-wallet.js";
import { describeError } from "../../utils/describe-error.js";
import { readRecoveryKey, sealRecoveryKey } from "../../utils/recovery-key.js";
import { useSession } from "../../utils/use-session.js";
import { Button } from "../button.js";
import { RecoveryKeyInput } from "./recovery-key-input.js";

export interface RecoveryKeyRestoreProps {
  wallet: AppWallet;
  onRestored: () => void;
}

/**
 * Opens the signed-in account's wallet on this browser with its recovery key. Only that wallet's
 * key is accepted: saving another one would replace the key on this browser.
 */
export function RecoveryKeyRestore({ wallet, onRestored }: RecoveryKeyRestoreProps) {
  const t = useT();
  const accountWallet = useSession().session?.walletAddress;
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const key = readRecoveryKey(input);
  const matches = !!key && !!accountWallet && normalizeWalletAddress(key.walletAddress) === normalizeWalletAddress(accountWallet);

  const restore = async () => {
    if (!key) return;
    setBusy(true);
    setError(null);
    try {
      wallet.ownerStore.save(await sealRecoveryKey(wallet, key));
      onRestored();
    } catch (err) {
      setError(describeError(err).message);
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-muted-foreground">{t("Paste the recovery key from Settings.")}</p>
      <RecoveryKeyInput value={input} onChange={setInput} />
      {matches && (
        <p className="text-xs text-muted-foreground">
          {t("This key restores account")} <span className="break-all font-mono text-foreground">{key.walletAddress}</span>
        </p>
      )}
      {key && accountWallet && !matches && <p className="text-sm text-destructive">{t("This key is for a different wallet.")}</p>}
      {error && <p className="text-sm text-destructive">{t(error)}</p>}
      <Button onClick={restore} disabled={busy || !matches}>
        {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {t("Restore account")}
      </Button>
    </div>
  );
}
