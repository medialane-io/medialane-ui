"use client";

import { LifeBuoy, Mail, Smartphone, Wallet } from "lucide-react";
import { emailRow, recoveryRow, walletRow, type EmailStatus } from "../../utils/settings-status.js";
import type { RecoveryState } from "../../utils/recovery-state.js";
import { useLocale, useT } from "../../i18n/provider.js";
import { SettingsGroup, SettingsRow } from "./settings-shell.js";

export interface AccountSettingsRowsProps {
  email: EmailStatus | null;
  walletDeployed: boolean | null;
  recovery: RecoveryState;
}

/** The Account and Security groups of the settings home. */
export function AccountSettingsRows({ email, walletDeployed, recovery }: AccountSettingsRowsProps) {
  const t = useT();
  const locale = useLocale();
  return (
    <>
      <SettingsGroup label={t("Account")}>
        <SettingsRow href="/settings/email" icon={Mail} label={t("Email")} status={emailRow(email, t, locale)} />
        <SettingsRow href="/settings/wallet" icon={Wallet} label={t("Wallet")} status={walletRow(walletDeployed, t)} />
      </SettingsGroup>
      <SettingsGroup label={t("Security")}>
        <SettingsRow href="/settings/devices" icon={Smartphone} label={t("Devices")} />
        <SettingsRow href="/settings/recovery" icon={LifeBuoy} label={t("Recovery")} status={recoveryRow(recovery, t)} />
      </SettingsGroup>
    </>
  );
}
