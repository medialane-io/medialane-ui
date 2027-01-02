"use client";

import { useEffect, useState } from "react";
import { Link2 } from "lucide-react";
import { useT } from "../../i18n/provider.js";
import type { AppWallet } from "../../utils/app-wallet.js";
import { useRecoveryKeySaved } from "../../utils/recovery-state.js";
import type { LinkSource } from "../../utils/use-account-link.js";
import { useWalletSession } from "../../utils/use-wallet-session.js";
import { AccountSection } from "../account/account-section.js";
import { LinkAccount } from "../connect/link-account.js";

export interface LinkAccountSectionProps {
  wallet: AppWallet;
  from: LinkSource;
}

/** Whether the account's wallet came from another app. Undefined until it is known; a failed read counts as no. */
function useWalletLinked(wallet: AppWallet, address: string | null): boolean | undefined {
  const [linked, setLinked] = useState<boolean>();
  useEffect(() => {
    setLinked(undefined);
    if (!address) return;
    let cancelled = false;
    const read = async () => Boolean((await wallet.getClient().api.account.walletRecovery()).linked);
    read()
      .catch(() => false)
      .then((value) => {
        if (!cancelled) setLinked(value);
      });
    return () => {
      cancelled = true;
    };
  }, [address, wallet]);
  return linked;
}

/** Replaces the account's wallet in this app with the person's wallet from another one. Hidden once that is done. */
export function LinkAccountSection({ wallet, from }: LinkAccountSectionProps) {
  const t = useT();
  const { address } = useWalletSession(wallet);
  const keySaved = useRecoveryKeySaved(address);
  const linked = useWalletLinked(wallet, address);
  if (!address || linked !== false) return null;
  return (
    <AccountSection
      icon={Link2}
      title={t("Use my {name} account", { name: from.name })}
      description={t("The wallet from {name} replaces the one here. Items in the current wallet stay there, and only its recovery key opens it again.", { name: from.name })}
    >
      {keySaved ? (
        <LinkAccount wallet={wallet} from={from} replace onLinked={() => {}} />
      ) : (
        <p className="text-sm text-muted-foreground">{t("Save the recovery key of the current wallet first.")}</p>
      )}
    </AccountSection>
  );
}
