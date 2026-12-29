"use client";

import { useState } from "react";
import useSWR from "swr";
import { MedialaneApiError, type ApiCreditOrder, type BoletoPayer } from "@medialane/sdk";
import { ActionButton } from "../action-button.js";
import { ToggleGroup } from "../create-form-primitives.js";
import { ActionModal } from "./action-modal.js";
import { AddressQr } from "./address-qr.js";
import { CopyAddress } from "./copy-address.js";
import { FundingField } from "./funding-field.js";
import { useT } from "../../i18n/provider.js";
import { msg } from "../../i18n/translate.js";
import { useFormat } from "../../i18n/use-format.js";
import { describeError } from "../../utils/describe-error.js";
import { useMedialaneClient } from "../../utils/use-medialane-client.js";

const METHODS = ["Pix", "Boleto"] as const;
const NO_PAYER: BoletoPayer = { name: "", taxId: "", address: "", postalCode: "" };
const REFUSALS: Record<number, string> = {
  400: msg("Check the CPF or CNPJ and the CEP."),
  409: msg("Add an email to the account to receive the boleto."),
};

const reasonFor = (err: unknown): string =>
  (err instanceof MedialaneApiError && REFUSALS[err.status]) || describeError(err).message;

export function BrlCredits({ onBack, onClose }: { onBack: () => void; onClose: () => void }) {
  const t = useT();
  const format = useFormat();
  const { api } = useMedialaneClient();
  const { data: price, error: priceError } = useSWR("credits-brl-price", () => api.credits.brlPrice());
  const [method, setMethod] = useState<string>(METHODS[0]);
  const [amount, setAmount] = useState("1000");
  const [payer, setPayer] = useState(NO_PAYER);
  const [order, setOrder] = useState<ApiCreditOrder | null>(null);
  const [sending, setSending] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);

  const brl = (centavos: number) => format.number(centavos / 100, { style: "currency", currency: "BRL" });
  const title = t("Add funds in Brazil");

  if (order) {
    return (
      <ActionModal title={title} onBack={() => setOrder(null)} onClose={onClose}>
        <div className="flex flex-col gap-4 text-center">
          <p className="text-sm font-semibold">
            {t("{credits} credits for {price}", { credits: format.number(order.credits), price: brl(order.centavos) })}
          </p>
          {order.pixCode ? (
            <>
              <AddressQr value={order.pixCode} />
              <CopyAddress address={order.pixCode} />
            </>
          ) : (
            <p className="text-sm">{t("The boleto arrives by email.")}</p>
          )}
          <p className="text-xs text-muted-foreground">
            {t("Credits are added after the payment is confirmed. Reference: {reference}", { reference: order.reference })}
          </p>
        </div>
      </ActionModal>
    );
  }

  const credits = Number(amount);
  const isBoleto = method === "Boleto";
  const ready = !!price && credits > 0 && (!isBoleto || Object.values(payer).every((value) => value.trim() !== ""));
  const problem = orderError ?? (priceError ? reasonFor(priceError) : null);

  const payerField = (key: keyof BoletoPayer) => ({
    value: payer[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setPayer((current) => ({ ...current, [key]: e.target.value })),
  });

  const submit = async () => {
    setSending(true);
    setOrderError(null);
    try {
      setOrder(await api.credits.order(isBoleto ? { method: "boleto", credits, payer } : { method: "pix", credits }));
    } catch (err) {
      setOrderError(reasonFor(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <ActionModal title={title} onBack={onBack} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <ToggleGroup value={method} options={METHODS} onChange={setMethod} />
        <FundingField
          label={t("Credits")}
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
          inputMode="numeric"
          autoComplete="off"
        />
        {isBoleto && (
          <>
            <FundingField label={t("Full name or company")} autoComplete="name" maxLength={120} {...payerField("name")} />
            <FundingField label={t("CPF or CNPJ")} autoComplete="off" maxLength={20} {...payerField("taxId")} />
            <FundingField label={t("Address")} autoComplete="street-address" maxLength={200} {...payerField("address")} />
            <FundingField label={t("CEP")} autoComplete="postal-code" inputMode="numeric" maxLength={9} {...payerField("postalCode")} />
          </>
        )}
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-brand-blue/[0.06] px-4 py-3 text-sm dark:bg-brand-blue/20">
          <span className="text-muted-foreground">{t("Total, fees included")}</span>
          <span className="font-semibold tabular-nums">{price ? brl(Math.round(credits * price.centavosPerCredit) + price.feeCentavos) : "—"}</span>
        </div>
        {problem && <p role="alert" className="px-1 text-xs text-destructive">{t(problem)}</p>}
        <ActionButton solid big onClick={submit} disabled={!ready || sending} className="w-full">
          {t("Continue")}
        </ActionButton>
      </div>
    </ActionModal>
  );
}
