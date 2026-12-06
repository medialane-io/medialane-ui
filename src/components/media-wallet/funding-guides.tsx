"use client";

import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { ActionButton } from "../action-button.js";
import { BackButton } from "./back-button.js";
import { CopyAddress } from "./copy-address.js";
import { FundingRow } from "./funding-row.js";
import { useT } from "../../i18n/provider.js";

export interface FundingGuideProps {
  address: string;
  onBack: () => void;
  /** Opens the wallet's Send screen. Leave out when the account can't send. */
  onSend?: () => void;
}

interface Guide {
  label: string;
  direction: "in" | "out";
  steps: ReactNode[];
}

/** "Send or receive from your exchange": the steps for each exchange, in and out. */
export function ExchangeGuide(props: FundingGuideProps) {
  const t = useT();

  // The coins each exchange sends and receives on Starknet.
  const exchanges = [
    { exchange: "Binance", coins: t("STRK, USDC or ETH") },
    { exchange: "Kraken", coins: "STRK" },
  ];

  const guides = exchanges.flatMap(({ exchange, coins }): Guide[] => [
    {
      label: t("Receive from {exchange}", { exchange }),
      direction: "in",
      steps: [
        t("In {exchange}, choose to withdraw {coins}.", { exchange, coins }),
        t("Choose Starknet as the network."),
        <AddressStep key="address" address={props.address} />,
        t("Send a small amount first. When it arrives, send the rest."),
      ],
    },
    {
      label: t("Send to {exchange}", { exchange }),
      direction: "out",
      steps: [
        t("In {exchange}, choose to deposit {coins}.", { exchange, coins }),
        t("Choose Starknet as the network and copy the address."),
        t("In your wallet, open Send, paste the address and choose the same coin."),
        t("Send a small amount first. When it arrives, send the rest."),
        t("To get cash, sell it in {exchange} and withdraw to your bank, where available.", { exchange }),
      ],
    },
  ]);

  return <GuideList guides={guides} {...props} />;
}

/** "How to transfer crypto to your wallet account": the steps from and to another wallet. */
export function TransferGuide(props: FundingGuideProps) {
  const t = useT();
  return (
    <GuideList
      guides={[
        {
          label: t("Receive from another wallet"),
          direction: "in",
          steps: [
            t("In the other wallet, choose to send STRK, USDC or ETH."),
            t("Choose Starknet as the network."),
            <AddressStep key="address" address={props.address} />,
            t("Send a small amount first. When it arrives, send the rest."),
          ],
        },
        {
          label: t("Send to another wallet"),
          direction: "out",
          steps: [
            t("In the other wallet, copy its Starknet address."),
            t("In your wallet, open Send, paste the address and choose the coin."),
            t("Send a small amount first. When it arrives, send the rest."),
          ],
        },
      ]}
      {...props}
    />
  );
}

function AddressStep({ address }: { address: string }) {
  const t = useT();
  return (
    <div className="flex flex-col gap-2">
      {t("Paste your wallet address:")}
      <CopyAddress address={address} />
    </div>
  );
}

function GuideList({ guides, onBack, onSend }: FundingGuideProps & { guides: Guide[] }) {
  const t = useT();
  const [open, setOpen] = useState<number | null>(null);
  const guide = open === null ? null : guides[open];

  if (!guide) {
    return (
      <div className="flex flex-col gap-3">
        <BackButton onBack={onBack} />
        <div className="flex flex-col gap-2">
          {guides.map(({ label, direction }, index) => (
            <FundingRow
              key={label}
              label={label}
              icon={direction === "in" ? <ArrowDown className="h-5 w-5" /> : <ArrowUp className="h-5 w-5" />}
              onClick={() => setOpen(index)}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <BackButton onBack={() => setOpen(null)} />
      <h3 className="text-sm font-semibold">{guide.label}</h3>
      <ol className="flex flex-col gap-3 text-sm leading-relaxed text-muted-foreground">
        {guide.steps.map((step, index) => (
          <li key={index} className="flex gap-3">
            <span className="font-semibold tabular-nums text-foreground">{index + 1}</span>
            <div className="min-w-0 flex-1">{step}</div>
          </li>
        ))}
      </ol>
      <p className="text-xs font-semibold text-brand-orange">{t("Use Starknet only. Funds sent on another network may be lost.")}</p>
      {guide.direction === "out" && onSend && (
        <ActionButton big onClick={onSend} className="w-full">
          {t("Send")}
        </ActionButton>
      )}
    </div>
  );
}
