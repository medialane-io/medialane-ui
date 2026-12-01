"use client";

import { useState } from "react";
import Image from "../image.js";
import { AddressQr } from "./address-qr.js";
import { CopyIcon } from "./copy-icon.js";
import { useT } from "../../i18n/provider.js";

/** "Receive from Starknet wallet": the account's Starknet address to copy, share or scan. */
export function ReceiveCard({ address }: { address: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator !== "undefined" && !!navigator.share;

  const copy = () => {
    navigator.clipboard?.writeText(address).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const share = () => {
    navigator.share?.({ text: address }).catch(() => {});
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-center text-sm text-muted-foreground">{t("Receive assets with your address:")}</p>

      <button
        onClick={copy}
        className="flex items-center justify-center gap-2 rounded-2xl bg-foreground/[0.06] px-4 py-3.5 text-center transition-colors active:bg-foreground/[0.1]"
      >
        <span className="break-all font-mono text-sm font-medium">{address}</span>
        {copied ? (
          <span className="shrink-0 text-xs font-semibold text-muted-foreground">{t("Copied ✓")}</span>
        ) : (
          <CopyIcon className="shrink-0 opacity-50" />
        )}
      </button>

      {canShare && (
        <button
          onClick={share}
          className="h-10 rounded-xl bg-foreground/[0.06] text-sm font-semibold transition-colors hover:bg-foreground/[0.1]"
        >
          {t("Share")}
        </button>
      )}

      <AddressQr value={address} />

      <div className="flex items-center gap-3 rounded-2xl bg-card/40 px-4 py-3 backdrop-blur-sm">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-foreground/[0.06]">
          <Image src="/Starknet-icon.svg" alt="Starknet" width={20} height={20} />
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t("Use Starknet only.")}
        </p>
      </div>
    </div>
  );
}
