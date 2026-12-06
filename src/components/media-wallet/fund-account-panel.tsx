"use client";

import { useState } from "react";
import { ArrowLeftRight, CreditCard, Shuffle } from "lucide-react";
import Image from "../image.js";
import { ActionModal } from "./action-modal.js";
import { BackButton } from "./back-button.js";
import { FundingRow } from "./funding-row.js";
import { NearIntentsReceive } from "./near-intents-receive.js";
import { ReceiveCard } from "./receive-card.js";
import { useMediaWalletApp } from "./types.js";
import { rampStarknetUrl } from "../../utils/ramp-starknet.js";
import { layerswapStarknetUrl } from "../../utils/layerswap-starknet.js";
import { useT } from "../../i18n/provider.js";

const FUNDING_DOCS_URL = "https://docs.medialane.io/learn/funding-your-account";

/**
 * "Fund your account": the ways to fund the Starknet account. Receiving from a
 * Starknet wallet or with NEAR Intents opens here; the other providers open in a new tab.
 */
export function FundAccountPanel({ address, onClose }: { address: string; onClose: () => void }) {
  const t = useT();
  const { starknetFunding } = useMediaWalletApp();
  const [view, setView] = useState<"options" | "starknet-receive" | "near-intents-receive">("options");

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

  const nearIntentsApi = starknetFunding?.nearIntentsStarknetApi;
  if (view === "near-intents-receive" && nearIntentsApi) {
    return (
      <ActionModal title={t("Receive with NEAR Intents")} onClose={onClose}>
        <NearIntentsReceive api={nearIntentsApi} address={address} onBack={() => setView("options")} />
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
        {nearIntentsApi && (
          <FundingRow label={t("Receive with NEAR Intents")} icon={<Shuffle className="h-5 w-5" />} onClick={() => setView("near-intents-receive")} />
        )}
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
