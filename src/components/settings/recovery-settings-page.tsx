"use client";

import type { ReactNode } from "react";
import { LifeBuoy, LogIn } from "lucide-react";
import { AccountSection } from "../account/account-section.js";
import { useT } from "../../i18n/provider.js";
import { RecoveryByEmailSection, type RecoveryByEmailSectionProps } from "./recovery-by-email-section.js";
import { RecoveryKeySection, type RecoveryKeySectionProps } from "./recovery-key-section.js";
import { SettingsPage } from "./settings-shell.js";

export interface RecoverySettingsPageProps extends Omit<RecoveryByEmailSectionProps, "address">, RecoveryKeySectionProps {
  address: string | null;
  /** The app's button that starts recovering a wallet with a key. */
  recoverWithKey: ReactNode;
}

/** Settings > Recovery. */
export function RecoverySettingsPage({ address, api, wallet, loadSealed, unlock, recoverWithKey }: RecoverySettingsPageProps) {
  const t = useT();
  return (
    <SettingsPage
      title={t("Recovery")}
      subtitle={t("Ways to restore this wallet on a new browser or device.")}
      icon={<LifeBuoy />}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {address ? <RecoveryKeySection loadSealed={loadSealed} unlock={unlock} /> : null}
        <AccountSection icon={LogIn} title={t("Recover with a key")} description={t("Paste a recovery key to switch wallets.")}>
          {recoverWithKey}
        </AccountSection>
        {address ? <RecoveryByEmailSection address={address} api={api} wallet={wallet} loadSealed={loadSealed} /> : null}
      </div>
    </SettingsPage>
  );
}
