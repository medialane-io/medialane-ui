"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { ActionButton } from "./action-button.js";
import { useT } from "../i18n/provider.js";

export function CopyButton({ text, label }: { text: string; label: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <ActionButton small type="button" onClick={() => void copy()} icon={copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}>
      {copied ? t("Copied") : label}
    </ActionButton>
  );
}
