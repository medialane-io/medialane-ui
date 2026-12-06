"use client";

import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { ActionButton } from "../action-button.js";
import { IconTile } from "../icon-tile.js";
import { ActionModal } from "./action-modal.js";
import { CopyAddress } from "./copy-address.js";
import { StarknetOnlyNote } from "./funding-note.js";
import { FundingRow, FundingRows } from "./funding-row.js";
import { useT } from "../../i18n/provider.js";

export interface FundingGuideProps {
  address: string;
  onBack: () => void;
  onClose: () => void;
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

  return <GuideList title={t("Your exchange")} guides={guides} {...props} />;
}

/** "How to transfer crypto to your wallet account": the steps from and to another wallet. */
export function TransferGuide(props: FundingGuideProps) {
  const t = useT();
  return (
    <GuideList
      title={t("Transfer crypto")}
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

function GuideList({ title, guides, onBack, onClose, onSend }: FundingGuideProps & { title: string; guides: Guide[] }) {
  const t = useT();
  const [open, setOpen] = useState<number | null>(null);
  const guide = open === null ? null : guides[open];

  return (
    <ActionModal title={guide?.label ?? title} onBack={guide ? () => setOpen(null) : onBack} onClose={onClose}>
      {guide ? (
        <div className="flex flex-col gap-5">
          <ol className="flex flex-col gap-3.5">
            {guide.steps.map((step, index) => (
              <li key={index} className="flex gap-3">
                <IconTile size="sm" className="h-7 w-7 tabular-nums">{index + 1}</IconTile>
                <div className="min-w-0 flex-1 pt-1 text-sm leading-snug text-foreground/90">{step}</div>
              </li>
            ))}
          </ol>
          <StarknetOnlyNote />
          {guide.direction === "out" && onSend && (
            <ActionButton solid big onClick={onSend} className="w-full">
              {t("Send")}
            </ActionButton>
          )}
        </div>
      ) : (
        <FundingRows>
          {guides.map(({ label, direction }, index) => (
            <FundingRow key={label} label={label} icon={direction === "in" ? <ArrowDown /> : <ArrowUp />} onClick={() => setOpen(index)} />
          ))}
        </FundingRows>
      )}
    </ActionModal>
  );
}
