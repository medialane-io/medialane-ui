"use client";

import type { ReactNode } from "react";
import { Smartphone } from "lucide-react";
import { DevicesSection } from "../account/devices-section.js";
import { useT } from "../../i18n/provider.js";
import type { AppWallet } from "../../utils/app-wallet.js";
import { useWalletSession } from "../../utils/use-wallet-session.js";
import { SettingsPage } from "./settings-shell.js";

export interface DevicesSettingsPageProps {
  wallet: AppWallet;
  /** What the app adds below the list. */
  children?: ReactNode;
}

/** Settings > Devices. */
export function DevicesSettingsPage({ wallet, children }: DevicesSettingsPageProps) {
  const t = useT();
  const { address } = useWalletSession(wallet);
  return (
    <SettingsPage
      title={t("Devices")}
      subtitle={t("Each approved device can sign for this account. Keep at least two, so losing one never locks the account.")}
      icon={<Smartphone />}
    >
      {address ? <DevicesSection walletAddress={address} wallet={wallet.mediaWallet} loadSealed={wallet.ownerStore.load} /> : null}
      {children}
    </SettingsPage>
  );
}
