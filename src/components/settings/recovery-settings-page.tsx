"use client";

import { useState, type ComponentType, type ReactNode } from "react";
import { LifeBuoy, LogIn } from "lucide-react";
import { AccountSection } from "../account/account-section.js";
import { Button } from "../button.js";
import { useT } from "../../i18n/provider.js";
import type { AppWallet } from "../../utils/app-wallet.js";
import { useWalletSession } from "../../utils/use-wallet-session.js";
import { RecoverWalletDialog } from "../wallet/recover-wallet-dialog.js";
import { RecoveryByEmailSection } from "./recovery-by-email-section.js";
import { RecoveryKeySection } from "./recovery-key-section.js";
import { SettingsPage } from "./settings-shell.js";

export interface RecoverySettingsPageProps {
  wallet: AppWallet;
  /**
   * The app's sign-in gate. The switch dialog stays outside it: once the wallet is switched, this
   * browser's key and the session disagree until the page reloads, and the gate closes.
   */
  gate: ComponentType<{ children: ReactNode }>;
}

/** Settings > Recovery. */
export function RecoverySettingsPage({ wallet, gate: Gate }: RecoverySettingsPageProps) {
  const t = useT();
  const { address } = useWalletSession(wallet);
  const [switching, setSwitching] = useState(false);
  const { mediaWallet, ownerStore, getClient } = wallet;
  return (
    <>
      <Gate>
        <SettingsPage
          title={t("Recovery")}
          subtitle={t("Ways to restore this wallet on a new browser or device.")}
          icon={<LifeBuoy />}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {address ? <RecoveryKeySection wallet={wallet} /> : null}
            <AccountSection icon={LogIn} title={t("Recover with a key")} description={t("Paste a recovery key to switch wallets.")}>
              <Button onClick={() => setSwitching(true)} size="sm">
                {t("Enter recovery key")}
              </Button>
            </AccountSection>
            {address ? <RecoveryByEmailSection address={address} getClient={getClient} wallet={mediaWallet} loadSealed={ownerStore.load} /> : null}
          </div>
        </SettingsPage>
      </Gate>
      <RecoverWalletDialog wallet={wallet} open={switching} onOpenChange={setSwitching} />
    </>
  );
}
