"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChevronDown, ShieldCheck } from "lucide-react";
import { formatAmount } from "@medialane/sdk";
import { ActionButton } from "../../action-button.js";
import { CurrencyIcon } from "../../currency-icon.js";
import { useMedialaneApp } from "../../medialane-app.js";
import { shortenAddress } from "../../../utils/address.js";
import { useLocalAmount } from "../../../utils/media-wallet/use-local-amount.js";
import { readTransfer, type ReadTransfer } from "../../../utils/media-wallet/read-transfer.js";
import { useErc20Balance } from "../../../utils/media-wallet/use-erc20-balance.js";
import { explorerTxUrl, fmt } from "../../../utils/media-wallet/wallet-format.js";
import { WALLET_TOKENS, type WalletToken } from "../../../utils/media-wallet/wallet-tokens.js";
import { sendToken } from "../../../utils/send-token.js";
import { successMessages } from "../../../utils/success-messages.js";
import { useConfetti } from "../../../utils/use-confetti.js";
import { isBusyPhase, useTransaction } from "../../../utils/use-transaction.js";
import { usdValueFor, useUsdPrices } from "../../../utils/use-usd-prices.js";
import { cn } from "../../../utils/cn.js";
import { useT } from "../../../i18n/provider.js";
import { useWalletNavigation } from "../navigation.js";
import { WalletScreen } from "../screen.js";
import { useMediaWalletApp } from "../types.js";

type Transfer = NonNullable<ReadTransfer["transfer"]>;
type Step = { name: "form" } | { name: "token" } | { name: "review"; transfer: Transfer };

const FIELD =
  "w-full rounded-2xl border border-border bg-foreground/[0.05] px-4 py-3 text-sm outline-none transition-colors focus:border-brand-purple";

/** Send a token: what and to whom, a review, then the result. A transfer that may have gone out is never offered again. */
export function SendScreen({ token: initialToken = WALLET_TOKENS[0]! }: { token?: WalletToken }) {
  const t = useT();
  const { getClient, walletAddress } = useMedialaneApp();
  const { setBusy, reset, close } = useWalletNavigation();
  const local = useLocalAmount();
  const tx = useTransaction();
  const [step, setStep] = useState<Step>({ name: "form" });
  const [token, setToken] = useState(initialToken);
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const { rawBalance: balance } = useErc20Balance(token.address, walletAddress);

  const busy = isBusyPhase(tx.phase);
  useEffect(() => {
    setBusy(busy);
    return () => setBusy(false);
  }, [busy, setBusy]);
  useConfetti(tx.phase === "success");

  const toForm = () => {
    tx.reset();
    setStep({ name: "form" });
  };

  if (step.name === "token") {
    return (
      <WalletScreen title={t("Choose currency")} onBack={toForm}>
        <div className="flex flex-col divide-y divide-border/40">
          {WALLET_TOKENS.map((option) => (
            <TokenOption
              key={option.symbol}
              token={option}
              owner={walletAddress}
              onSelect={() => {
                setToken(option);
                toForm();
              }}
            />
          ))}
        </div>
      </WalletScreen>
    );
  }

  if (step.name === "review") {
    const { transfer } = step;
    if (busy) return <Sending confirming={tx.phase === "confirming"} />;
    if (tx.phase === "success") {
      const done = successMessages.sent(
        { amount: local(transfer.amount), symbol: transfer.token.symbol, to: shortenAddress(transfer.recipient) },
        t,
      );
      return (
        <Result title={done.title} onBack={() => reset()} txHash={tx.txHash} action={{ label: t("Close"), onClick: close }}>
          {done.description}
        </Result>
      );
    }
    if (tx.phase === "error" && tx.maybeSent) {
      return (
        <Result
          title={t("Transfer not confirmed")}
          onBack={() => reset()}
          txHash={tx.txHash}
          action={
            tx.txHash
              ? { label: t("Close"), onClick: close }
              : { label: t("Open activity"), onClick: () => reset({ name: "activity" }) }
          }
        >
          {tx.txHash ? t(tx.error ?? "") : t("This transfer may have gone through. Check your activity before sending again.")}
        </Result>
      );
    }
    if (tx.phase === "error") {
      return (
        <Result
          title={t("Transfer failed")}
          onBack={toForm}
          txHash={null}
          action={tx.retryable ? { label: t("Try again"), onClick: toForm } : { label: t("Close"), onClick: close }}
        >
          {t(tx.error ?? "")}
        </Result>
      );
    }
    return (
      <Review
        transfer={transfer}
        onBack={toForm}
        onSend={() =>
          void tx.run(async (signer) => {
            await sendToken(signer, getClient(), {
              token: transfer.token.address,
              recipient: transfer.recipient,
              amount: transfer.amountRaw,
            });
          })
        }
      />
    );
  }

  const { transfer, recipientProblem, amountProblem } = readTransfer({ to, amount, token, owner: walletAddress, balance });

  const paste = () => {
    navigator.clipboard?.readText().then((text) => setTo(text.trim()), () => {});
  };

  return (
    <WalletScreen title={t("Send")}>
      <div className="flex flex-col gap-3">
        <div>
          <div className="flex items-center gap-2">
            <input
              aria-label={t("Recipient")}
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="0x…"
              autoComplete="off"
              spellCheck={false}
              className={cn(FIELD, "w-0 flex-1 font-mono")}
            />
            {to.trim() === "" && (
              <button
                onClick={paste}
                className="shrink-0 rounded-2xl bg-background/40 px-3 py-3 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
              >
                {t("Paste")}
              </button>
            )}
          </div>
          {recipientProblem && (
            <Problem>
              {recipientProblem === "address" && t("Not a valid Starknet address.")}
              {recipientProblem === "own-address" && t("This is your own address.")}
              {recipientProblem === "token-contract" && t("This is the {symbol} contract, not an account.", { symbol: token.symbol })}
            </Problem>
          )}
        </div>

        <div>
          <div className="relative">
            <input
              aria-label={t("Amount")}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={local("0.00")}
              inputMode="decimal"
              autoComplete="off"
              className={cn(FIELD, "pr-36")}
            />
            <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
              <button
                onClick={() => setAmount(local(formatAmount(balance!.toString(), token.decimals)))}
                disabled={balance === null}
                className="rounded-full bg-foreground/[0.06] px-2 py-1 text-2xs font-bold text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
              >
                {t("MAX")}
              </button>
              <button
                onClick={() => setStep({ name: "token" })}
                className="flex items-center gap-1 rounded-full bg-foreground/[0.06] px-2.5 py-1 text-xs font-semibold"
              >
                <CurrencyIcon symbol={token.symbol} size={16} />
                {token.symbol}
                <ChevronDown className="h-3 w-3 opacity-50" />
              </button>
            </div>
          </div>
          {amountProblem && (
            <Problem>{amountProblem === "balance" ? t("Amount exceeds balance.") : t("Enter an amount like 12.5.")}</Problem>
          )}
          <p className="mt-1.5 px-1 text-xs text-muted-foreground">
            {t("Balance:")} {balance === null ? "…" : local(fmt(balance, token.decimals))}
          </p>
        </div>

        <ActionButton
          solid
          big
          onClick={() => transfer && setStep({ name: "review", transfer })}
          disabled={!transfer}
          className="mt-1 w-full"
        >
          {t("Review")}
        </ActionButton>
      </div>
    </WalletScreen>
  );
}

function Problem({ children }: { children: ReactNode }) {
  return <p className="mt-1.5 px-1 text-xs text-destructive">{children}</p>;
}

function TokenOption({ token, owner, onSelect }: { token: WalletToken; owner: string | null; onSelect: () => void }) {
  const local = useLocalAmount();
  const { rawBalance } = useErc20Balance(token.address, owner);
  return (
    <button onClick={onSelect} className="flex items-center gap-3 py-3 text-left transition-opacity active:opacity-70">
      <CurrencyIcon symbol={token.symbol} size={28} />
      <span className="min-w-0 flex-1 text-sm font-semibold">{token.symbol}</span>
      <span className="text-sm font-semibold tabular-nums text-muted-foreground">
        {rawBalance === null ? "…" : local(fmt(rawBalance, token.decimals))}
      </span>
    </button>
  );
}

function Review({ transfer, onBack, onSend }: { transfer: Transfer; onBack: () => void; onSend: () => void }) {
  const t = useT();
  const local = useLocalAmount();
  const usd = usdValueFor(transfer.amount, transfer.token.symbol, useUsdPrices());
  return (
    <WalletScreen title={t("Review")} onBack={onBack}>
      <div className="flex flex-col items-center gap-2 py-2 text-center">
        <CurrencyIcon symbol={transfer.token.symbol} size={40} />
        <p className="break-all font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight tabular-nums">
          {`${local(transfer.amount)} ${transfer.token.symbol}`}
        </p>
        {usd && <p className="text-sm text-muted-foreground">{`≈ ${usd}`}</p>}
      </div>
      <div className="rounded-2xl bg-foreground/[0.05] p-4">
        <p className="text-xs text-muted-foreground">{t("Recipient")}</p>
        <p className="mt-1 break-all font-mono text-sm font-medium">{transfer.recipient}</p>
      </div>
      <div className="flex flex-col gap-3">
        <ActionButton solid big onClick={onSend} className="w-full">
          {t("Send")}
        </ActionButton>
        <p className="flex items-center justify-center gap-1.5 text-2xs text-muted-foreground">
          <ShieldCheck className="h-3 w-3 shrink-0" />
          {t("Transfers are permanent.")}
        </p>
      </div>
    </WalletScreen>
  );
}

function Sending({ confirming }: { confirming: boolean }) {
  const t = useT();
  return (
    <div role="status" className="flex min-h-full flex-col items-center justify-center gap-4 px-5 py-8 text-center">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-foreground" />
      <p className="text-sm font-semibold">{confirming ? t("Waiting for confirmation") : t("Sending")}</p>
      <p className="text-xs text-muted-foreground">{t("This usually takes 10–30 seconds.")}</p>
    </div>
  );
}

function Result({ title, onBack, txHash, action, children }: {
  title: string;
  onBack: () => void;
  txHash: string | null;
  action: { label: string; onClick: () => void };
  children: ReactNode;
}) {
  const t = useT();
  const { explorerUrl } = useMediaWalletApp();
  return (
    <WalletScreen onBack={onBack}>
      <div role="status" className="flex flex-col items-center gap-3 py-4 text-center">
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight">{title}</h1>
        <p className="break-words text-sm leading-relaxed text-muted-foreground">{children}</p>
        {txHash && (
          <a
            href={explorerTxUrl(explorerUrl, txHash)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-brand-blue hover:underline"
          >
            {t("View transaction ↗")}
          </a>
        )}
      </div>
      <ActionButton solid big onClick={action.onClick} className="w-full">
        {action.label}
      </ActionButton>
    </WalletScreen>
  );
}
