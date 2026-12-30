"use client";

import { useEffect, useId, useState } from "react";
import useSWR from "swr";
import { ChevronDown, Clock } from "lucide-react";
import { ActionButton } from "../action-button.js";
import { CurrencyIcon } from "../currency-icon.js";
import { ActionModal } from "./action-modal.js";
import { AddressQr } from "./address-qr.js";
import { CopyAddress } from "./copy-address.js";
import { FundingNote } from "./funding-note.js";
import { FundingRow, FundingRows } from "./funding-row.js";
import { useT } from "../../i18n/provider.js";
import { useFormat } from "../../i18n/use-format.js";
import { useDebouncedValue } from "../../utils/use-debounced-value.js";
import {
  NEAR_INTENTS_STARKNET_COINS,
  NearIntentsStarknetError,
  fetchNearIntentsStarknetStatus,
  normalizeCoinAmount,
  requestNearIntentsStarknetQuote,
  type NearIntentsStarknetCoin,
  type NearIntentsStarknetQuote,
  type NearIntentsStarknetQuoteRequest,
} from "../../utils/near-intents-starknet.js";

const STATUS_REFRESH_MS = 10_000;
const FUNDING_INPUT =
  "w-full rounded-2xl border border-border bg-foreground/[0.05] px-4 py-3 text-sm outline-none transition-colors focus:border-brand-purple";

interface Deposit {
  coin: NearIntentsStarknetCoin;
  amount: string;
  quote: NearIntentsStarknetQuote;
  depositAddress: string;
  sendBy: string;
}

/**
 * "Ramp funds with NEAR Intents": send a coin from another network and receive
 * STRK in the Starknet account `address`. `api` is the app's NEAR Intents route.
 */
export function NearIntentsReceive({ api, address, onBack, onClose }: {
  api: string;
  address: string;
  onBack: () => void;
  onClose: () => void;
}) {
  const t = useT();
  const id = useId();
  const [coin, setCoin] = useState<NearIntentsStarknetCoin>(NEAR_INTENTS_STARKNET_COINS[0]);
  const [choosingCoin, setChoosingCoin] = useState(false);
  const [amount, setAmount] = useState("");
  const [refundTo, setRefundTo] = useState("");
  const [deposit, setDeposit] = useState<Deposit | null>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<unknown>(null);

  const filled = Number(amount) > 0 && refundTo.trim() !== "";
  const requestKey = filled ? JSON.stringify({ coin: coin.id, amount, address, refundTo: refundTo.trim() }) : null;
  const settledKey = useDebouncedValue(requestKey, 400);
  const settled = requestKey !== null && requestKey === settledKey;
  const price = useSWR(
    settled ? ["near-intents-starknet-price", api, requestKey] : null,
    () => requestNearIntentsStarknetQuote(api, { ...(JSON.parse(requestKey!) as Omit<NearIntentsStarknetQuoteRequest, "preview">), preview: true }),
    { shouldRetryOnError: false, revalidateOnFocus: false },
  );

  const title = t("Ramp funds with NEAR Intents");

  if (deposit) {
    return (
      <ActionModal title={title} onBack={onBack} onClose={onClose}>
        <NearIntentsDeposit api={api} deposit={deposit} onRestart={() => setDeposit(null)} />
      </ActionModal>
    );
  }

  if (choosingCoin) {
    return (
      <ActionModal title={t("You send")} onBack={() => setChoosingCoin(false)} onClose={onClose}>
        <FundingRows>
          {NEAR_INTENTS_STARKNET_COINS.map((option) => (
            <FundingRow
              key={option.id}
              label={t("{symbol} on {network}", { symbol: option.symbol, network: option.network })}
              icon={<CurrencyIcon symbol={option.symbol} size={32} />}
              tone="none"
              onClick={() => {
                if (option.network !== coin.network) setRefundTo("");
                setCoin(option);
                setCreateError(null);
                setChoosingCoin(false);
              }}
            />
          ))}
        </FundingRows>
      </ActionModal>
    );
  }

  const error = createError ?? price.error;
  const problem = error instanceof NearIntentsStarknetError ? error : error ? new NearIntentsStarknetError("unavailable") : null;

  const create = async () => {
    setCreating(true);
    setCreateError(null);
    try {
      const quote = await requestNearIntentsStarknetQuote(api, { coin: coin.id, amount, address, refundTo: refundTo.trim(), preview: false });
      if (!quote.depositAddress || !quote.sendBy) throw new NearIntentsStarknetError("unavailable");
      setDeposit({ coin, amount, quote, depositAddress: quote.depositAddress, sendBy: quote.sendBy });
    } catch (e) {
      setCreateError(e);
    } finally {
      setCreating(false);
    }
  };

  return (
    <ActionModal title={title} onBack={onBack} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted-foreground">{t("Send crypto from another network. It arrives as STRK.")}</p>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-amount`} className="px-1 text-xs font-semibold text-muted-foreground">{t("You send")}</label>
          <input
            id={`${id}-amount`}
            value={amount}
            onChange={(e) => {
              setAmount(normalizeCoinAmount(e.target.value));
              setCreateError(null);
            }}
            placeholder="0.00"
            inputMode="decimal"
            autoComplete="off"
            className={FUNDING_INPUT}
          />
          <button
            onClick={() => setChoosingCoin(true)}
            className="flex items-center gap-2 rounded-2xl bg-foreground/[0.06] px-4 py-3 text-sm font-semibold transition-colors hover:bg-foreground/[0.1]"
          >
            <CurrencyIcon symbol={coin.symbol} size={18} />
            <span className="flex-1 text-left">{t("{symbol} on {network}", { symbol: coin.symbol, network: coin.network })}</span>
            <ChevronDown className="h-4 w-4 opacity-50" />
          </button>
          {problem?.problem === "amount-too-low" && (
            <p className="px-1 text-xs text-destructive">
              {problem.minimum
                ? t("Send at least {minimum} {symbol}.", { minimum: problem.minimum, symbol: coin.symbol })
                : t("This amount is too small.")}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-refund`} className="px-1 text-xs font-semibold text-muted-foreground">{t("Refund address")}</label>
          <input
            id={`${id}-refund`}
            value={refundTo}
            onChange={(e) => {
              setRefundTo(e.target.value);
              setCreateError(null);
            }}
            spellCheck={false}
            autoComplete="off"
            className={`${FUNDING_INPUT} font-mono`}
          />
          {problem?.problem === "refund-address" ? (
            <p className="px-1 text-xs text-destructive">{t("Not a valid address on {network}.", { network: coin.network })}</p>
          ) : (
            <p className="px-1 text-xs text-muted-foreground">
              {t("Use your personal wallet on {network}. Any {symbol} refund goes there.", { network: coin.network, symbol: coin.symbol })}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl bg-brand-blue/[0.06] px-4 py-3 text-sm dark:bg-brand-blue/20">
          <span className="shrink-0 text-muted-foreground">{t("You receive")}</span>
          <span className="text-right font-semibold tabular-nums">
            {price.data ? <StrkAmount quote={price.data} /> : filled && !problem ? "…" : "—"}
          </span>
        </div>

        {problem?.problem === "unavailable" && (
          <p className="px-1 text-xs text-destructive">{t("NEAR Intents can't do this transfer right now. Try another amount or coin.")}</p>
        )}

        <ActionButton solid big onClick={create} disabled={!price.data || creating} className="w-full">
          {t("Continue")}
        </ActionButton>
      </div>
    </ActionModal>
  );
}

function StrkAmount({ quote }: { quote: NearIntentsStarknetQuote }) {
  const t = useT();
  const format = useFormat();
  return (
    <>
      {t("about {amount} STRK ({usd})", {
        amount: format.number(Number(quote.strk), { maximumFractionDigits: 2 }),
        usd: `$${format.number(Number(quote.usd), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      })}
    </>
  );
}

function NearIntentsDeposit({ api, deposit, onRestart }: { api: string; deposit: Deposit; onRestart: () => void }) {
  const t = useT();
  const format = useFormat();
  const { coin, amount, quote, depositAddress, sendBy } = deposit;
  const { data: status = "waiting" } = useSWR(
    ["near-intents-starknet-status", api, depositAddress],
    () => fetchNearIntentsStarknetStatus(api, depositAddress),
    { refreshInterval: (latest) => (latest === "done" || latest === "refunded" || latest === "failed" ? 0 : STATUS_REFRESH_MS) },
  );

  // Reads the clock instead of one long timer, which stops while a phone sleeps.
  const [expired, setExpired] = useState(() => Date.now() >= Date.parse(sendBy));
  useEffect(() => {
    const timer = setInterval(() => setExpired(Date.now() >= Date.parse(sendBy)), 1000);
    return () => clearInterval(timer);
  }, [sendBy]);

  const restart = (
    <ActionButton solid big onClick={onRestart} className="w-full">
      {t("Start again")}
    </ActionButton>
  );

  if (status === "done") return <p className="py-4 text-center text-sm font-semibold">{t("Your STRK is in your account.")}</p>;
  if (status === "refunded") {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-center text-sm">{t("Your {symbol} was sent back to your refund address.", { symbol: coin.symbol })}</p>
        {restart}
      </div>
    );
  }
  if (status === "failed") {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-center text-sm">{t("This transfer didn't finish. Give NEAR Intents support this address:")}</p>
        <CopyAddress address={depositAddress} />
      </div>
    );
  }
  if (status === "converting") {
    return (
      <div className="flex flex-col gap-2 py-4 text-center">
        <p className="text-sm font-semibold">{t("Converting to STRK…")}</p>
        <p className="text-xs text-muted-foreground">{t("You can close this. Your STRK arrives on its own.")}</p>
      </div>
    );
  }
  if (expired) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-center text-sm font-semibold">{t("This address has expired. Don't send to it.")}</p>
        {restart}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-center text-sm font-semibold">
        {t("Send {amount} {symbol} on {network} to this address:", { amount, symbol: coin.symbol, network: coin.network })}
      </p>
      <CopyAddress address={depositAddress} />
      <AddressQr value={depositAddress} size={160} />
      <FundingNote tone="orange" icon={<Clock className="h-5 w-5 text-brand-orange" />}>
        {t("Use {network} only. Send before {time}.", {
          network: coin.network,
          time: format.dateTime(sendBy, { hour: "numeric", minute: "2-digit" }),
        })}
      </FundingNote>
      <div className="flex flex-col gap-1 text-center text-xs text-muted-foreground">
        <p>
          {t("You receive")} <StrkAmount quote={quote} />
        </p>
        <p>{t("Waiting for your transfer…")}</p>
      </div>
    </div>
  );
}
