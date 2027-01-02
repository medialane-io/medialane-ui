"use client";

import { useCallback, useEffect, useState } from "react";
import { LifeBuoy, Loader2, ShieldAlert } from "lucide-react";
import { turnOnRecovery, type EscapeInfo, type GuardianInfo, type MediaWallet, type SealedOwner } from "@medialane/sdk/starknet";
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
  address: string;
  getClient: () => { api: RecoveryApi };
  wallet: Parameters<typeof turnOnRecovery>[1] & Pick<MediaWallet, "cancelEscape" | "getGuardians" | "getEscape">;
  loadSealed: LoadSealedOwner;
}

/** A key replacement started by a guardian that has not finished, expired or been cancelled. */
const isReplacingKey = (escape: EscapeInfo | null) =>
  escape?.escapeType === "Owner" && (escape.status === "NotReady" || escape.status === "Ready");

/**
 * The backup key kept by the service, which brings the wallet back through the account email.
 * A wallet can have a guardian of its own instead. The service knows nothing about that one, so
 * the guardian and any key replacement under way are read from the chain.
 */
export function RecoveryByEmailSection({ address, getClient, wallet, loadSealed }: RecoveryByEmailSectionProps) {
  const intl = useFormat();
  const t = useT();
  const [status, setStatus] = useState<WalletRecovery | "unreachable" | null>(null);
  const [guardians, setGuardians] = useState<GuardianInfo[]>([]);
  const [escape, setEscape] = useState<EscapeInfo | null>(null);
  const [busy, setBusy] = useState<"on" | "cancel" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    await Promise.all([
      getClient().api.account.walletRecovery().then(setStatus).catch(() => setStatus("unreachable")),
      wallet.getGuardians(address).then(setGuardians).catch(() => setGuardians([])),
      wallet.getEscape(address).then(setEscape).catch(() => setEscape(null)),
    ]);
  }, [address, getClient, wallet]);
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
      await turnOnRecovery(getClient().api, wallet, sealed);
      for (let attempt = 0; attempt < READ_ATTEMPTS; attempt++) {
        const next = await getClient().api.account.walletRecovery();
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

  const service = status === "unreachable" ? null : status;
  const ownGuardian = service !== null && !service.enabled && guardians.length > 0;
  const recovering = service !== null && service.state !== "none";
  const day = (seconds: number) => intl.date(seconds * 1000, { month: "short", day: "numeric" });

  return (
    <AccountSection
      icon={LifeBuoy}
      title={t("Recovery by email")}
      description={t("A backup key brings this wallet back on any browser through the account email.")}
      status={service?.enabled ? t("On") : undefined}
      statusTone="ok"
      className="sm:col-span-2"
    >
      {recovering ? (
        <Alert variant="destructive">
          <ShieldAlert className="h-4 w-4" />
          <AlertDescription>
            {service.state === "ready" ? t("Recovery can finish anytime.") : t("Recovery finishes on {value}.", { value: day(service.readyAt ?? 0) })}
            <Button onClick={cancel} disabled={busy !== null} variant="destructive" size="sm" className="mt-2 w-full">
              {busy === "cancel" && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              {t("Cancel recovery")}
            </Button>
          </AlertDescription>
        </Alert>
      ) : escape && isReplacingKey(escape) ? (
        <Alert variant="destructive">
          <ShieldAlert className="h-4 w-4" />
          <AlertDescription>
            <p className="font-medium">{t("A guardian is replacing the key of this wallet.")}</p>
            <p>
              {escape.status === "Ready" ? t("It can finish anytime.") : t("It can finish from {value}.", { value: day(escape.readyAt) })}{" "}
              {t("Cancelling it needs the guardian's approval.")}
            </p>
          </AlertDescription>
        </Alert>
      ) : null}
      {status === null ? (
        <p className="text-sm text-muted-foreground">{t("Checking…")}</p>
      ) : service === null ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">{t("The recovery status could not be loaded.")}</p>
          <Button onClick={() => void refresh()} variant="soft" size="sm">
            {t("Try again")}
          </Button>
        </div>
      ) : service.linked ? (
        <p className="text-sm text-muted-foreground">{t("This wallet came from another app. Recovery by email is managed there.")}</p>
      ) : ownGuardian ? (
        <p className="text-sm text-muted-foreground">
          {t("This wallet has its own guardian, so recovery by email cannot be turned on.")}
        </p>
      ) : service.enabled ? null : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">{t("Recovery is off.")}</p>
          <Button onClick={turnOn} disabled={busy !== null || !service.guardianPubkey} size="sm">
            {busy === "on" && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
            {t("Turn on recovery")}
          </Button>
        </div>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </AccountSection>
  );
}
