"use client";

import { useState } from "react";
import { ArrowLeftRight, BookOpen, CreditCard, Landmark, Shuffle } from "lucide-react";
import Image from "../image.js";
import { ActionModal } from "./action-modal.js";
import { BackButton } from "./back-button.js";
import { ExchangeGuide, TransferGuide } from "./funding-guides.js";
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
 * Starknet wallet or with NEAR Intents opens here, as do the exchange and transfer
 * guides; the other providers open in a new tab. `onSend` opens Send from the guides.
 */
export function FundAccountPanel({ address, onClose, onSend }: { address: string; onClose: () => void; onSend?: () => void }) {
  const t = useT();
  const { starknetFunding } = useMediaWalletApp();
  const [view, setView] = useState<"options" | "starknet-receive" | "near-intents-receive" | "exchange-guide" | "transfer-guide">("options");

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
      <ActionModal title={t("Ramp funds with NEAR Intents")} onClose={onClose}>
        <NearIntentsReceive api={nearIntentsApi} address={address} onBack={() => setView("options")} />
      </ActionModal>
    );
  }

  if (view === "exchange-guide" || view === "transfer-guide") {
    const Guide = view === "exchange-guide" ? ExchangeGuide : TransferGuide;
    return (
      <ActionModal title={view === "exchange-guide" ? t("Your exchange") : t("Transfer crypto")} onClose={onClose}>
        <Guide address={address} onBack={() => setView("options")} onSend={onSend} />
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
          <FundingRow label={t("Ramp funds with NEAR Intents")} icon={<Shuffle className="h-5 w-5" />} onClick={() => setView("near-intents-receive")} />
        )}
        {ramp && <FundingRow label={t("Add money with Ramp")} icon={<CreditCard className="h-5 w-5" />} href={ramp} />}
        {moonPay && <FundingRow label={t("Add money with MoonPay")} icon={<CreditCard className="h-5 w-5" />} href={moonPay} />}
        {layerswap && <FundingRow label={t("Ramp with Layerswap")} icon={<ArrowLeftRight className="h-5 w-5" />} href={layerswap} />}
        <FundingRow
          label={t("Send or receive from your exchange (Binance, Kraken)")}
          icon={<Landmark className="h-5 w-5" />}
          onClick={() => setView("exchange-guide")}
        />
        <FundingRow
          label={t("How to transfer crypto to your wallet account")}
          icon={<BookOpen className="h-5 w-5" />}
          onClick={() => setView("transfer-guide")}
        />
      </div>
      <div className="mt-4 text-center">
        <a href={FUNDING_DOCS_URL} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-brand-blue hover:underline">
          {t("How to fund your account")}
        </a>
      </div>
    </ActionModal>
  );
}
