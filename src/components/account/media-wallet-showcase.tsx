"use client";

import type { ElementType, ReactNode } from "react";
import { ArrowUpRight, Fingerprint, Gem, KeyRound, LifeBuoy, Plus, Smartphone, Zap } from "lucide-react";
import Link from "../link.js";
import { ActionButton } from "../action-button.js";
import { AddressDisplay } from "../address-display.js";
import { Button } from "../button.js";
import { IconTile } from "../icon-tile.js";
import { MediaWalletIcon } from "../media-wallet-icon.js";
import { useMediaWallet } from "../media-wallet/media-wallet-overlay.js";
import { Pill } from "../panel.js";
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
              <Pill className="bg-white/10 text-white">{isDeployed ? t("Active") : t("Setting up")}</Pill>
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

export interface MediaWalletFeaturesProps {
  /** How many devices can sign; null while unknown. */
  devices: number | null;
  /** Whether a way to recover the wallet is set up; null when unknown. */
  recoveryReady: boolean | null;
  devicesHref?: string;
  recoveryHref?: string;
}

/** What Media Wallet does. Devices and Recovery show the account's own state and link to their settings. */
export function MediaWalletFeatures({
  devices,
  recoveryReady,
  devicesHref = "/settings/devices",
  recoveryHref = "/settings/recovery",
}: MediaWalletFeaturesProps) {
  const t = useT();
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold tracking-tight">{t("What Media Wallet does")}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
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
        <Feature
          icon={Smartphone}
          title={t("Devices")}
          href={devicesHref}
          status={devices ? t("Active: {count}", { count: devices }) : undefined}
        >
          {t("Each device signs with its own key. If one is lost, the others keep access.")}
        </Feature>
        <Feature
          icon={LifeBuoy}
          title={t("Recovery")}
          href={recoveryHref}
          status={recoveryReady === null ? undefined : recoveryReady ? t("Ready") : t("Not set up")}
        >
          {t("A recovery key or a guardian restores the wallet on a new device.")}
        </Feature>
      </div>
    </section>
  );
}

function Feature({
  icon: Icon,
  title,
  status,
  href,
  children,
}: {
  icon: ElementType;
  title: string;
  status?: string;
  href?: string;
  children: ReactNode;
}) {
  const t = useT();
  return (
    <div className="panel flex items-start gap-3 p-5">
      <IconTile>
        <Icon />
      </IconTile>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-foreground">{title}</h3>
          {status ? <Pill>{status}</Pill> : null}
        </div>
        <p className="text-sm text-muted-foreground">{children}</p>
        {href ? (
          <div className="pt-2">
            <ActionButton asChild small>
              <Link href={href} aria-label={t("Manage {title}", { title })}>
                {t("Manage")}
              </Link>
            </ActionButton>
          </div>
        ) : null}
      </div>
    </div>
  );
}
