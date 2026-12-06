"use client";

import { useState } from "react";
import { CopyIcon } from "./copy-icon.js";
import { useT } from "../../i18n/provider.js";

/** A whole address that copies when pressed. */
export function CopyAddress({ address }: { address: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard?.writeText(address).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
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
  );
}
