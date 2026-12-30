"use client";

import { useState } from "react";
import { ArrowLeftRight, Banknote, BookOpen, CircleHelp, CreditCard, Landmark, Shuffle } from "lucide-react";
import Image from "../image.js";
import { ActionModal } from "./action-modal.js";
import { BrlDeposit } from "./brl-deposit.js";
import { ExchangeGuide, TransferGuide } from "./funding-guides.js";
import { FundingRow, FundingRows } from "./funding-row.js";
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
  const [view, setView] = useState<"options" | "starknet-receive" | "near-intents-receive" | "brl-deposit" | "exchange-guide" | "transfer-guide">("options");

  const back = () => setView("options");

  if (view === "starknet-receive") {
    return (
      <ActionModal title={t("Receive from Starknet wallet")} onBack={back} onClose={onClose}>
        <ReceiveCard address={address} />
      </ActionModal>
    );
  }

  const nearIntentsApi = starknetFunding?.nearIntentsStarknetApi;
  if (view === "near-intents-receive" && nearIntentsApi) {
    return <NearIntentsReceive api={nearIntentsApi} address={address} onBack={back} onClose={onClose} />;
  }

  if (view === "brl-deposit") return <BrlDeposit onBack={back} onClose={onClose} />;
  if (view === "exchange-guide") return <ExchangeGuide address={address} onBack={back} onClose={onClose} onSend={onSend} />;
  if (view === "transfer-guide") return <TransferGuide address={address} onBack={back} onClose={onClose} onSend={onSend} />;

  const moonPay = starknetFunding?.moonPayStarknetBuyUrl?.(address) ?? null;
  const ramp = rampStarknetUrl(address, starknetFunding?.rampStarknet);
  const layerswap = starknetFunding?.layerswapStarknet ? layerswapStarknetUrl(address) : null;

  return (
    <ActionModal title={t("Fund your account")} onClose={onClose}>
      <FundingRows>
        <FundingRow
          label={t("Receive from Starknet wallet")}
          icon={<Image src="/Starknet-icon.svg" alt="" width={20} height={20} />}
          onClick={() => setView("starknet-receive")}
        />
        {nearIntentsApi && (
          <FundingRow label={t("Ramp funds with NEAR Intents")} icon={<Shuffle />} onClick={() => setView("near-intents-receive")} />
        )}
        {ramp && <FundingRow label={t("Add money with Ramp")} icon={<CreditCard />} href={ramp} />}
        {moonPay && <FundingRow label={t("Add money with MoonPay")} icon={<CreditCard />} href={moonPay} />}
        {layerswap && <FundingRow label={t("Ramp with Layerswap")} icon={<ArrowLeftRight />} href={layerswap} />}
        <FundingRow label={t("Add funds in Brazil")} icon={<Banknote />} onClick={() => setView("brl-deposit")} />
        <FundingRow
          label={t("Send or receive from your exchange (Binance, Kraken)")}
          icon={<Landmark />}
          tone="guide"
          onClick={() => setView("exchange-guide")}
        />
        <FundingRow
          label={t("How to transfer crypto to your wallet account")}
          icon={<BookOpen />}
          tone="guide"
          onClick={() => setView("transfer-guide")}
        />
        <FundingRow label={t("How to fund your account")} icon={<CircleHelp />} tone="guide" href={FUNDING_DOCS_URL} />
      </FundingRows>
    </ActionModal>
  );
}
