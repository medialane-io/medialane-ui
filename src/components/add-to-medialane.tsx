"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { ActionButton } from "./action-button.js";
import { Input } from "./input.js";
import { useMedialaneApp } from "./medialane-app.js";
import { useT } from "../i18n/provider.js";
import { cn } from "../utils/cn.js";

type RequestState = "idle" | "sending" | "requested" | "failed";

const isAddress = (value: string) => /^0x[0-9a-fA-F]{1,64}$/.test(value.trim());

export interface AddToMedialaneProps {
  contract?: string;
  className?: string;
}

export function AddToMedialane({ contract, className }: AddToMedialaneProps) {
  const t = useT();
  const { getClient, ensureSignedIn } = useMedialaneApp();
  const [address, setAddress] = useState("");
  const [state, setState] = useState<RequestState>("idle");
  const target = contract ?? address.trim();

  const request = async () => {
    setState("sending");
    try {
      await ensureSignedIn?.();
      await getClient().api.account.contactSupport({ message: `Add to Medialane: ${target}` });
      setState("requested");
    } catch {
      setState("failed");
    }
  };

  const label = state === "requested" ? t("Requested") : state === "failed" ? t("Try again") : t("Request");

  return (
    <div className={cn("panel mx-auto flex w-full max-w-sm flex-col items-center gap-6 p-8 [--field-h:3.5rem] text-center", className)}>
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Plus className="h-6 w-6" />
      </span>
      <p className="text-xl font-bold">{t("Add to Medialane")}</p>
      {contract ? null : (
        <Input
          value={address}
          onChange={(e) => {
            setAddress(e.target.value);
            setState("idle");
          }}
          placeholder="0x…"
          aria-label={t("Contract address")}
          className="font-mono"
        />
      )}
      <ActionButton
        ring
        big
        className="w-full"
        onClick={request}
        disabled={state === "sending" || state === "requested" || !isAddress(target)}
      >
        {label}
      </ActionButton>
    </div>
  );
}
