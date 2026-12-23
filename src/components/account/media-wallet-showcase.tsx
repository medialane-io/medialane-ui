"use client";

import type { ElementType, ReactNode } from "react";
import { ArrowUpRight, Fingerprint, Gem, KeyRound, LifeBuoy, Plus, Smartphone, Zap } from "lucide-react";
import Link from "../link.js";
import { AddressDisplay } from "../address-display.js";
import { Button } from "../button.js";
import { AccountSection } from "./account-section.js";
import { IconTile } from "../icon-tile.js";
import { MediaWalletIcon } from "../media-wallet-icon.js";
import { useMediaWallet } from "../media-wallet/media-wallet-overlay.js";
import { StatusPill } from "../status-pill.js";
import { useT } from "../../i18n/provider.js";

const ON_NAVY = "bg-white/10 text-white hover:bg-white/20 hover:text-white";

export interface MediaWalletHeroProps {
  address: string | null;
  /** Whether the account contract is onchain; null while unknown. */
  isDeployed: boolean | null;
  explorerUrl: string;
}

/** The Media Wallet page header: the mark, what it is, the account's address and the ways into it. */
export function MediaWalletHero({ address, isDeployed, explorerUrl }: MediaWalletHeroProps) {
  const t = useT();
  const { open } = useMediaWallet();
  return (
    <header className="space-y-6 rounded-3xl bg-brand-navy p-6 text-white sm:p-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <MediaWalletIcon className="h-24 w-24 shrink-0 sm:h-28 sm:w-28" />
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("Media Wallet")}</h1>
            {isDeployed === null ? null : (
              <StatusPill tone={isDeployed ? "ok" : "warn"} className="bg-white/10 text-white">
                {isDeployed ? t("Active") : t("Setting up")}
              </StatusPill>
            )}
          </div>
          <p className="max-w-xl text-white/80">
            {t("A self-custodial wallet: an audited, battle-tested smart contract that keeps the assets safe and secure.")}
          </p>
        </div>
      </div>
      {address ? (
        <>
          <div className="space-y-1">
            <p className="text-sm text-white/70">{t("The account's unique onchain address")}</p>
            <AddressDisplay address={address} full showCopy className="break-all" />
            {isDeployed === false ? (
              <p className="text-sm text-white/70">{t("The address is reserved while the wallet finishes setting up onchain.")}</p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" className="bg-white text-brand-navy hover:bg-white/90" onClick={() => open()}>
              {t("Open wallet")}
            </Button>
            <Button size="sm" className={ON_NAVY} onClick={() => open({ name: "home", autoOpenFundAccount: true })}>
              <Plus />
              {t("Add funds")}
            </Button>
            <Button asChild size="sm" className={ON_NAVY}>
              <a href={`${explorerUrl}/contract/${address}`} target="_blank" rel="noopener noreferrer">
                {t("View on explorer")}
                <ArrowUpRight />
              </a>
            </Button>
          </div>
        </>
      ) : null}
    </header>
  );
}

/** What Media Wallet does. Information only: the account's own controls are in `MediaWalletActions`. */
export function MediaWalletFeatures() {
  const t = useT();
  return (
    <section className="space-y-5">
      <h2 className="text-xl font-bold tracking-tight">{t("What Media Wallet does")}</h2>
      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <Feature icon={KeyRound} title={t("Self-custody")}>
          {t("The key that controls the wallet is kept on the owner's device, sealed by a passkey.")}
        </Feature>
        <Feature icon={Fingerprint} title={t("Passkey approval")}>
          {t("A face, a fingerprint or the screen lock approves each action. There is no seed phrase.")}
        </Feature>
        <Feature icon={Zap} title={t("Sponsored transactions")}>
          {t("Medialane covers the network fees for minting and trading.")}
        </Feature>
        <Feature icon={Gem} title={t("Digital assets")}>
          {t("Art, music, tickets, memberships, certificates and coins are kept together.")}
        </Feature>
      </div>
    </section>
  );
}

function Feature({ icon: Icon, title, children }: { icon: ElementType; title: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <IconTile>
        <Icon />
      </IconTile>
      <div className="min-w-0 space-y-1">
        <h3 className="text-base font-bold text-foreground">{title}</h3>
        <p className="text-sm text-muted-foreground">{children}</p>
      </div>
    </div>
  );
}

export interface MediaWalletActionsProps {
  /** How many devices can sign; null while unknown. */
  devices: number | null;
  /** Whether a way to recover the wallet is set up; null when unknown. */
  recoveryReady: boolean | null;
  devicesHref?: string;
  recoveryHref?: string;
  /** The app's own `AccountSection` cards, after Devices and Recovery. */
  children?: ReactNode;
}

/** The wallet's controls, as solid cards that each end in a button. */
export function MediaWalletActions({
  devices,
  recoveryReady,
  devicesHref = "/settings/devices",
  recoveryHref = "/settings/recovery",
  children,
}: MediaWalletActionsProps) {
  const t = useT();
  const manage = (href: string, title: string) => (
    <Button asChild size="sm">
      <Link href={href} aria-label={t("Manage {title}", { title })}>
        {t("Manage")}
      </Link>
    </Button>
  );
  return (
    <section className="space-y-5">
      <h2 className="text-xl font-bold tracking-tight">{t("Manage wallet")}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <AccountSection
          icon={Smartphone}
          title={t("Devices")}
          description={t("Each device signs with its own key. If one is lost, the others keep access.")}
          status={devices ? t("Active: {count}", { count: devices }) : undefined}
          statusTone="ok"
        >
          {manage(devicesHref, t("Devices"))}
        </AccountSection>
        <AccountSection
          icon={LifeBuoy}
          title={t("Recovery")}
          description={t("A recovery key, or recovery by email when it is on, restores the wallet on a new device.")}
          status={recoveryReady === null ? undefined : recoveryReady ? t("Ready") : t("Not set up")}
          statusTone={recoveryReady ? "ok" : "warn"}
        >
          {manage(recoveryHref, t("Recovery"))}
        </AccountSection>
        {children}
      </div>
    </section>
  );
}
