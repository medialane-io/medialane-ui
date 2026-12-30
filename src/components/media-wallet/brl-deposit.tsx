"use client";

import { useState } from "react";
import useSWR from "swr";
import { Check, Copy } from "lucide-react";
import type { ApiBrlDeposit } from "@medialane/sdk";
import { ActionButton } from "../action-button.js";
import { ActionModal } from "./action-modal.js";
import { AddressQr } from "./address-qr.js";
import { useT } from "../../i18n/provider.js";
import { useFormat } from "../../i18n/use-format.js";
import { cn } from "../../utils/cn.js";
import { describeError } from "../../utils/describe-error.js";
import { useMedialaneClient } from "../../utils/use-medialane-client.js";

const QUICK_AMOUNTS = [50, 100, 250, 500];

function useBrl() {
  const format = useFormat();
  return (centavos: number) => format.number(centavos / 100, { style: "currency", currency: "BRL" });
}

/** "Add funds in Brazil": choose an amount in reais, then pay it with Pix. */
export function BrlDeposit({ onBack, onClose }: { onBack: () => void; onClose: () => void }) {
  const t = useT();
  const format = useFormat();
  const brl = useBrl();
  const { api } = useMedialaneClient();
  const { data: fee, error: feeError } = useSWR("brl-deposit-fee", () => api.deposits.brlFee());
  const [reais, setReais] = useState(100);
  const [deposit, setDeposit] = useState<ApiBrlDeposit | null>(null);
  const [sending, setSending] = useState(false);
  const [requestError, setRequestError] = useState<unknown>(null);

  const title = t("Add funds in Brazil");

  if (deposit) {
    return (
      <ActionModal title={title} onBack={() => setDeposit(null)} onClose={onClose}>
        <PixPayment deposit={deposit} />
      </ActionModal>
    );
  }

  const centavos = reais * 100;
  const amount = reais ? format.number(reais) : "";
  const error = requestError ?? feeError;

  const submit = async () => {
    setSending(true);
    setRequestError(null);
    try {
      setDeposit(await api.deposits.requestBrl({ centavos }));
    } catch (err) {
      setRequestError(err);
    } finally {
      setSending(false);
    }
  };

  return (
    <ActionModal title={title} onBack={onBack} onClose={onClose}>
      <div className="flex flex-col gap-5">
        <label className="flex items-baseline justify-center gap-2 rounded-2xl bg-foreground/[0.05] px-4 py-5 transition-shadow focus-within:ring-2 focus-within:ring-ring">
          <span className="text-xl font-semibold text-muted-foreground">R$</span>
          <input
            aria-label={t("Amount in reais (R$)")}
            value={amount}
            style={{ width: `${Math.max(amount.length, 1) + 0.25}ch` }}
            onChange={(e) => setReais(Number(e.target.value.replace(/\D/g, "").slice(0, 9)))}
            placeholder="0"
            inputMode="numeric"
            autoComplete="off"
            className="max-w-[80%] bg-transparent text-4xl font-bold tabular-nums tracking-tight outline-none placeholder:text-muted-foreground/40"
          />
        </label>

        <div className="grid grid-cols-4 gap-2">
          {QUICK_AMOUNTS.map((option) => (
            <button
              key={option}
              onClick={() => setReais(option)}
              aria-pressed={reais === option}
              className={cn(
                "h-10 rounded-xl text-sm font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                reais === option ? "bg-foreground text-background" : "bg-foreground/[0.06] hover:bg-foreground/[0.1]",
              )}
            >
              R$ {option}
            </button>
          ))}
        </div>

        <dl className="flex flex-col gap-2 px-1 text-sm tabular-nums">
          <div className="flex justify-between text-muted-foreground">
            <dt>{t("Deposit")}</dt>
            <dd>{brl(centavos)}</dd>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <dt>{t("Fees")}</dt>
            <dd>{fee ? brl(fee.feeCentavos) : "—"}</dd>
          </div>
          <div className="mt-1 flex justify-between border-t border-border pt-3 text-base font-bold">
            <dt>{t("Total")}</dt>
            <dd>{fee ? brl(centavos + fee.feeCentavos) : "—"}</dd>
          </div>
        </dl>

        {error ? <p role="alert" className="px-1 text-xs text-destructive">{t(describeError(error).message)}</p> : null}
        <ActionButton solid big onClick={submit} disabled={!fee || !centavos || sending} className="w-full">
          {t("Pay with Pix")}
        </ActionButton>
      </div>
    </ActionModal>
  );
}

function PixPayment({ deposit }: { deposit: ApiBrlDeposit }) {
  const t = useT();
  const brl = useBrl();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(deposit.pixCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 text-center">
      <div>
        <p className="text-3xl font-bold tabular-nums tracking-tight">{brl(deposit.totalCentavos)}</p>
        <p className="mt-1 text-balance text-sm text-muted-foreground">{t("Scan with your bank app or copy the code.")}</p>
      </div>
      <AddressQr value={deposit.pixCode} />
      <p className="select-all truncate rounded-xl bg-foreground/[0.05] px-3 py-2.5 font-mono text-xs text-muted-foreground">{deposit.pixCode}</p>
      <ActionButton solid big onClick={copy} icon={copied ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />} className="w-full">
        {copied ? t("Copied") : t("Copy Pix code")}
      </ActionButton>
      <p className="text-balance text-xs text-muted-foreground">
        {t("Funds are added after the payment is confirmed. Reference: {reference}", { reference: deposit.reference })}
      </p>
    </div>
  );
}
