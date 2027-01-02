"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import Link from "./link.js";
import { useMedialaneApp } from "./medialane-app.js";
import { describeError } from "../utils/describe-error.js";
import { ActionButton } from "./action-button.js";
import { Button } from "./button.js";
import { Input } from "./input.js";
import { Label } from "./label.js";
import { msg, useT } from "../i18n/index.js";

type Step = "input" | "verifying" | "claimed" | "failed";

const REASONS: Record<string, string> = {
  owner_mismatch: msg("Owned by a different wallet"),
  owner_check_failed: msg("Ownership check unavailable"),
  not_erc20: msg("Not a coin contract"),
  no_total_supply: msg("Not a coin contract"),
};

const isValidAddress = (a: string) => /^0x[0-9a-fA-F]{40,64}$/.test(a.trim());

export function ClaimCoinPanel() {
  const t = useT();
  const { walletAddress, getClient, ensureSignedIn, onRequireWallet, connectLabel } = useMedialaneApp();
  const [address, setAddress] = useState("");
  const [step, setStep] = useState<Step>("input");
  const [reason, setReason] = useState("");

  async function claim() {
    setStep("verifying");
    try {
      await ensureSignedIn?.();
      const result = await getClient().api.coins.claim(address.trim());
      if (result.verified) {
        setStep("claimed");
      } else {
        setReason(REASONS[result.reason] ?? msg("Ownership check unavailable"));
        setStep("failed");
      }
    } catch (err) {
      setReason(describeError(err).message);
      setStep("failed");
    }
  }

  if (step === "claimed") {
    return (
      <div className="space-y-4 rounded-2xl border-[1.5px] border-border p-5">
        <p className="font-semibold">{t("Coin claimed")}</p>
        <Button asChild size="sm">
          <Link href="/portfolio">{t("View in portfolio")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2.5">
        <Label htmlFor="coin-contract">{t("Contract address")}</Label>
        <Input
          id="coin-contract"
          placeholder="0x…"
          value={address}
          onChange={(e) => {
            setAddress(e.target.value);
            setStep("input");
          }}
          disabled={step === "verifying"}
          className="font-mono"
        />
      </div>
      {step === "failed" ? <p role="alert" className="text-sm text-destructive">{t(reason)}</p> : null}
      {walletAddress ? (
        <ActionButton ring big onClick={claim} disabled={step === "verifying" || !isValidAddress(address)} className="w-full">
          {step === "verifying" ? <><Loader2 className="h-4 w-4 animate-spin" />{t("Verifying…")}</> : step === "failed" ? t("Try again") : t("Verify & claim")}
        </ActionButton>
      ) : (
        <ActionButton ring big onClick={onRequireWallet} className="w-full">{connectLabel ?? t("Connect")}</ActionButton>
      )}
    </div>
  );
}
