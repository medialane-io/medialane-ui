"use client";

import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { useT } from "../../i18n/provider.js";
import type { AppWallet } from "../../utils/app-wallet.js";
import { useAccountLink, type LinkSource } from "../../utils/use-account-link.js";
import { Button } from "../button.js";

export interface LinkAccountProps {
  wallet: AppWallet;
  from: LinkSource;
  /** Gives up the wallet the account has in this app. */
  replace?: boolean;
  onLinked: () => void;
  /** Called once the person has started, so other choices can step aside. */
  onStarted?: () => void;
}

/** Brings the person's wallet from another Medialane app into this one. */
export function LinkAccount({ wallet, from, replace, onLinked, onStarted }: LinkAccountProps) {
  const t = useT();
  const { state, error, prepare, ask } = useAccountLink(wallet, from, { replace, onLinked });
  const started = state === "ready" || state === "waiting" || state === "finishing";

  useEffect(() => {
    if (started) onStarted?.();
  }, [started, onStarted]);

  return (
    <div className="w-full space-y-3">
      {started ? (
        <p className="text-sm text-muted-foreground">
          {state === "finishing"
            ? t("Approved. Connecting the account…")
            : state === "waiting"
              ? t("Approve in the {name} window. Keep this page open.", { name: from.name })
              : t("{name} opens in a new window to approve this app.", { name: from.name })}
        </p>
      ) : null}
      {error ? <p role="alert" className="text-sm text-destructive">{t(error)}</p> : null}
      {started ? (
        <Button size="lg" className="w-full" onClick={ask} disabled={state !== "ready"}>
          {state === "ready" ? null : <Loader2 className="h-4 w-4 animate-spin" />}
          {t("Open {name}", { name: from.name })}
        </Button>
      ) : (
        <Button size="lg" className="h-auto min-h-11 w-full whitespace-normal py-2.5" onClick={prepare} disabled={state === "preparing"}>
          {state === "preparing" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {t("Continue with my {name} account", { name: from.name })}
        </Button>
      )}
    </div>
  );
}
