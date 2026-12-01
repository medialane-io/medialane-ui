"use client";

import { useState, type ReactNode } from "react";
import { ArrowLeftRight, ChevronRight, CreditCard, ExternalLink } from "lucide-react";
import Image from "../image.js";
import { IconTile } from "../icon-tile.js";
import { ActionModal } from "./action-modal.js";
import { BackButton } from "./back-button.js";
import { ReceiveCard } from "./receive-card.js";
import { useMediaWalletApp } from "./types.js";
import { rampStarknetUrl } from "../../utils/ramp-starknet.js";
import { layerswapStarknetUrl } from "../../utils/layerswap-starknet.js";
import { useT } from "../../i18n/provider.js";

const FUNDING_DOCS_URL = "https://docs.medialane.io/learn/funding-your-account";

/**
 * "Fund your account": the ways to fund the Starknet account. Receiving from a
 * Starknet wallet opens here; each provider opens in a new tab.
 */
export function FundAccountPanel({ address, onClose }: { address: string; onClose: () => void }) {
  const t = useT();
  const { starknetFunding } = useMediaWalletApp();
  const [view, setView] = useState<"options" | "starknet-receive">("options");

  if (view === "starknet-receive") {
    return (
      <ActionModal title={t("Receive from Starknet wallet")} onClose={onClose}>
        <div className="mb-3">
          <BackButton onBack={() => setView("options")} />
        </div>
        <ReceiveCard address={address} />
      </ActionModal>
    );
  }

  const moonPay = starknetFunding?.moonPayStarknetBuyUrl?.(address) ?? null;
  const ramp = rampStarknetUrl(address, starknetFunding?.rampStarknet);
  const layerswap = starknetFunding?.layerswapStarknet ? layerswapStarknetUrl(address) : null;

  return (
    <ActionModal title={t("Fund your account")} onClose={onClose}>
      <div className="flex flex-col gap-2">
        <FundingRow
          label={t("Receive from Starknet wallet")}
          icon={<Image src="/Starknet-icon.svg" alt="" width={20} height={20} />}
          onClick={() => setView("starknet-receive")}
        />
        {ramp && <FundingRow label={t("Add money with Ramp")} icon={<CreditCard className="h-5 w-5" />} href={ramp} />}
        {moonPay && <FundingRow label={t("Add money with MoonPay")} icon={<CreditCard className="h-5 w-5" />} href={moonPay} />}
        {layerswap && <FundingRow label={t("Ramp with Layerswap")} icon={<ArrowLeftRight className="h-5 w-5" />} href={layerswap} />}
      </div>
      <div className="mt-4 text-center">
        <a href={FUNDING_DOCS_URL} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-brand-blue hover:underline">
          {t("How to fund your account")}
        </a>
      </div>
    </ActionModal>
  );
}

function FundingRow({ label, icon, href, onClick }: { label: string; icon: ReactNode; href?: string; onClick?: () => void }) {
  const className =
    "flex w-full items-center gap-3 rounded-2xl bg-foreground/[0.04] px-4 py-3 text-left transition-colors hover:bg-foreground/[0.08] active:bg-foreground/[0.1]";
  const body = (
    <>
      <IconTile size="sm">{icon}</IconTile>
      <span className="min-w-0 flex-1 text-sm font-semibold">{label}</span>
      {href ? <ExternalLink className="h-4 w-4 shrink-0 opacity-50" /> : <ChevronRight className="h-4 w-4 shrink-0 opacity-50" />}
    </>
  );
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {body}
    </a>
  ) : (
    <button onClick={onClick} className={className}>
      {body}
    </button>
  );
}
