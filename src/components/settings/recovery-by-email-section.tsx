"use client";

import { useCallback, useEffect, useState } from "react";
import { LifeBuoy, Loader2, ShieldAlert } from "lucide-react";
import { turnOnRecovery, type MediaWallet, type SealedOwner } from "@medialane/sdk/starknet";
import { AccountSection } from "../account/account-section.js";
import type { LoadSealedOwner } from "../account/wallet-types.js";
import { Alert, AlertDescription } from "../alert.js";
import { Button } from "../button.js";
import { describeError } from "../../utils/describe-error.js";
import { useT } from "../../i18n/provider.js";
import { useFormat } from "../../i18n/use-format.js";

type WalletRecovery = Awaited<ReturnType<RecoveryApi["account"]["walletRecovery"]>>;

const READ_ATTEMPTS = 20;
const READ_DELAY_MS = 3000;

type RecoveryApi = Parameters<typeof turnOnRecovery>[0];

export interface RecoveryByEmailSectionProps {
  api: () => RecoveryApi;
  wallet: Parameters<typeof turnOnRecovery>[1] & Pick<MediaWallet, "cancelEscape">;
  loadSealed: LoadSealedOwner;
}

/** The backup key kept by the service, which brings the wallet back through the account email. */
export function RecoveryByEmailSection({ api, wallet, loadSealed }: RecoveryByEmailSectionProps) {
  const intl = useFormat();
  const t = useT();
  const [status, setStatus] = useState<WalletRecovery | null>(null);
  const [busy, setBusy] = useState<"on" | "cancel" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(() => api().account.walletRecovery().then(setStatus).catch(() => setStatus(null)), [api]);
  useEffect(() => {
    void refresh();
  }, [refresh]);

  const run = async (kind: "on" | "cancel", action: (sealed: SealedOwner) => Promise<void>) => {
    const sealed = loadSealed();
    if (!sealed) return;
    setBusy(kind);
    setError(null);
    try {
      await action(sealed);
    } catch (err) {
      setError(describeError(err).message);
    } finally {
      setBusy(null);
    }
  };

  const turnOn = () =>
    run("on", async (sealed) => {
      await turnOnRecovery(api(), wallet, sealed);
      for (let attempt = 0; attempt < READ_ATTEMPTS; attempt++) {
        const next = await api().account.walletRecovery();
        setStatus(next);
        if (next.enabled) return;
        await new Promise((resolve) => setTimeout(resolve, READ_DELAY_MS));
      }
    });

  const cancel = () =>
    run("cancel", async (sealed) => {
      await wallet.cancelEscape(sealed);
      await refresh();
    });

  if (!status) return null;

  return (
    <AccountSection
      icon={LifeBuoy}
      title={t("Recovery by email")}
      description={t("A backup key brings this wallet back on any browser through the account email.")}
      status={status.enabled ? t("On") : undefined}
      statusTone="ok"
      className="sm:col-span-2"
    >
      {status.state !== "none" && (
        <Alert variant="destructive">
          <ShieldAlert className="h-4 w-4" />
          <AlertDescription>{t.rich("{value}{button}", { value: status.state === "ready"
              ? t("Recovery can finish anytime.")
              : t("Recovery finishes on {value}.", { value: intl.date((status.readyAt ?? 0) * 1000, { month: "short", day: "numeric" }) }), button: <Button onClick={cancel} disabled={busy !== null} variant="destructive" size="sm" className="mt-2 w-full">
              {busy === "cancel" && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              {t("Cancel recovery")}
            </Button> })}
          </AlertDescription>
        </Alert>
      )}
      {status.enabled ? null : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">{t("Recovery is off.")}</p>
          <Button onClick={turnOn} disabled={busy !== null || !status.guardianPubkey} size="sm">
            {busy === "on" && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
            {t("Turn on recovery")}
          </Button>
        </div>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </AccountSection>
  );
}
