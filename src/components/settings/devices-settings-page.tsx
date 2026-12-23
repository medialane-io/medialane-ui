"use client";

import type { ReactNode } from "react";
import { Smartphone } from "lucide-react";
import { DevicesSection, type DevicesSectionProps } from "../account/devices-section.js";
import { useT } from "../../i18n/provider.js";
import { SettingsPage } from "./settings-shell.js";

export interface DevicesSettingsPageProps extends Omit<DevicesSectionProps, "walletAddress"> {
  address: string | null;
  /** What the app adds below the list. */
  children?: ReactNode;
}

/** Settings > Devices. */
export function DevicesSettingsPage({ address, wallet, loadSealed, children }: DevicesSettingsPageProps) {
  const t = useT();
  return (
    <SettingsPage
      title={t("Devices")}
      subtitle={t("Each approved device can sign for this account. Keep at least two, so losing one never locks the account.")}
      icon={<Smartphone />}
    >
      {address ? <DevicesSection walletAddress={address} wallet={wallet} loadSealed={loadSealed} /> : null}
      {children}
    </SettingsPage>
  );
}
