"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { cn } from "../utils/cn.js";
import { shortenAddress } from "../utils/address.js";
import { useT } from "../i18n/provider.js";

export interface AddressDisplayProps {
  address: string;
  className?: string;

  chars?: number;
  /** Show the whole address instead of a shortened one. */
  full?: boolean;
  showCopy?: boolean;
}

export function AddressDisplay({
  address,
  className,
  chars = 4,
  full = false,
  showCopy = true,
}: AddressDisplayProps) {
  const t = useT();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <span
      className={cn("inline-flex items-center gap-1 font-mono text-sm", className)}
      title={address}
      aria-label={address}
    >
      {full ? address : shortenAddress(address, chars)}
      {showCopy && (
        <button
          onClick={handleCopy}
          className="opacity-60 hover:opacity-100 transition-opacity"
          aria-label={t("Copy address")}
        >
          {copied
            ? <Check className="h-3 w-3 text-brand-blue" />
            : <Copy className="h-3 w-3" />}
        </button>
      )}
    </span>
  );
}
