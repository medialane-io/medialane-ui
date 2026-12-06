"use client";

import { AddressQr } from "./address-qr.js";
import { CopyAddress } from "./copy-address.js";
import { StarknetOnlyNote } from "./funding-note.js";
import { useT } from "../../i18n/provider.js";

/** "Receive from Starknet wallet": the account's Starknet address to copy, share or scan. */
export function ReceiveCard({ address }: { address: string }) {
  const t = useT();
  const canShare = typeof navigator !== "undefined" && !!navigator.share;

  const share = () => {
    navigator.share?.({ text: address }).catch(() => {});
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-center text-sm text-muted-foreground">{t("Receive assets with your address:")}</p>

      <CopyAddress address={address} />

      {canShare && (
        <button
          onClick={share}
          className="h-10 rounded-xl bg-foreground/[0.06] text-sm font-semibold transition-colors hover:bg-foreground/[0.1]"
        >
          {t("Share")}
        </button>
      )}

      <AddressQr value={address} />

      <StarknetOnlyNote />
    </div>
  );
}
