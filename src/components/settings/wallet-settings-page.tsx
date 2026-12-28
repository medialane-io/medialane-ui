"use client";

import type { ReactNode } from "react";
import { MediaWalletActions, MediaWalletFeatures, MediaWalletHero } from "../account/media-wallet-showcase.js";
import type { AppWallet } from "../../utils/app-wallet.js";
import { useWalletSecurity } from "../../utils/use-wallet-security.js";
import { useWalletSession } from "../../utils/use-wallet-session.js";
import { RecoveryKeySection } from "./recovery-key-section.js";
import { SettingsShowcase } from "./settings-shell.js";

export interface WalletSettingsPageProps {
  wallet: AppWallet;
  explorerUrl: string;
  /** The app's own `AccountSection` cards, last under Manage wallet. */
  children?: ReactNode;
}

/** Settings > Wallet. */
export function WalletSettingsPage({ wallet, explorerUrl, children }: WalletSettingsPageProps) {
  const { address, isDeployed } = useWalletSession(wallet);
  const { devices, recovery } = useWalletSecurity(address, wallet.mediaWallet);
  return (
    <SettingsShowcase>
      <MediaWalletHero address={address} isDeployed={isDeployed} explorerUrl={explorerUrl} />
      <MediaWalletFeatures />
      <MediaWalletActions devices={devices} recoveryReady={recovery === "unknown" ? null : recovery === "ready"}>
        {address ? <RecoveryKeySection wallet={wallet} className={children ? undefined : "sm:col-span-2"} /> : null}
        {children}
      </MediaWalletActions>
    </SettingsShowcase>
  );
}
