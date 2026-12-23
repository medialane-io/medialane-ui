"use client";

import type { ReactNode } from "react";
import { MediaWalletActions, MediaWalletFeatures, MediaWalletHero, type MediaWalletHeroProps } from "../account/media-wallet-showcase.js";
import type { WalletSecurity } from "../../utils/use-wallet-security.js";
import { RecoveryKeySection, type RecoveryKeySectionProps } from "./recovery-key-section.js";
import { SettingsShowcase } from "./settings-shell.js";

export interface WalletSettingsPageProps extends MediaWalletHeroProps, RecoveryKeySectionProps {
  security: WalletSecurity;
  /** The app's own `AccountSection` cards, last under Manage wallet. */
  children?: ReactNode;
}

/** Settings > Wallet. */
export function WalletSettingsPage({ address, isDeployed, explorerUrl, security, loadSealed, unlock, children }: WalletSettingsPageProps) {
  return (
    <SettingsShowcase>
      <MediaWalletHero address={address} isDeployed={isDeployed} explorerUrl={explorerUrl} />
      <MediaWalletFeatures />
      <MediaWalletActions
        devices={security.devices}
        recoveryReady={security.recovery === "unknown" ? null : security.recovery === "ready"}
      >
        {address ? <RecoveryKeySection loadSealed={loadSealed} unlock={unlock} className={children ? undefined : "sm:col-span-2"} /> : null}
        {children}
      </MediaWalletActions>
    </SettingsShowcase>
  );
}
