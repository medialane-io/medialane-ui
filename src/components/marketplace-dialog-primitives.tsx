"use client";

import type { ReactNode } from "react";
import Image from "./image.js";
import { AlertCircle, ExternalLink, Loader2, Wallet } from "lucide-react";
import { Alert, AlertDescription } from "./alert.js";
import { Button } from "./button.js";
import { CurrencyIcon } from "./currency-icon.js";
import { cn } from "../utils/cn.js";
import { choiceClass } from "../utils/field-styles.js";
import { formatDisplayPrice, isStableCurrency } from "../utils/format.js";
import { useT } from "../i18n/provider.js";
import { ActionButton } from "./action-button.js";
import { IconTile } from "./icon-tile.js";

interface MarketplaceTxLinkProps {
  txHash: string;
  explorerUrl: string;
  className?: string;
}

export function MarketplaceTxLink({ txHash, explorerUrl, className }: MarketplaceTxLinkProps) {
  return (
    <a
      href={`${explorerUrl}/tx/${txHash}`}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors",
        className
      )}
    >
      <span className="tabular-nums">{txHash.slice(0, 10)}…{txHash.slice(-8)}</span>
      <ExternalLink className="h-3 w-3" />
    </a>
  );
}

interface MarketplaceProcessingStateProps {
  title: string;
  description?: string;
  imageUrl?: string | null;
  imageAlt?: string;
  txHash?: string | null;
  explorerUrl?: string;
}

export function MarketplaceProcessingState({
  title,
  description = "Keep this window open until it finishes.",
  imageUrl,
  imageAlt = "Token preview",
  txHash,
  explorerUrl,
}: MarketplaceProcessingStateProps) {
  return (
    <div className="flex flex-col items-center gap-5 p-6 py-8">
      {imageUrl ? (
        <div className="relative h-20 w-20 rounded-2xl overflow-hidden">
          <Image src={imageUrl} alt={imageAlt} fill sizes="80px" className="object-cover" unoptimized />
          <div className="absolute inset-0 bg-background/50 flex items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-primary" />
          </div>
        </div>
      ) : (
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      )}
      <div className="text-center space-y-1">
        <p className="font-semibold">{title}</p>
        {txHash && explorerUrl ? (
          <MarketplaceTxLink txHash={txHash} explorerUrl={explorerUrl} className="mt-1" />
        ) : null}
      </div>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

type MarketplaceSignInGateProps = {
  title: string;
  description: string;
  ctaLabel?: string;
} & ({ href: string; onClick?: never } | { onClick: () => void; href?: never });

export function MarketplaceSignInGate({ title, description, href, onClick, ctaLabel = "Set up account" }: MarketplaceSignInGateProps) {
  return (
    <div className="flex flex-col items-center gap-4 p-6 py-10 text-center">
      <Wallet className="h-10 w-10 text-muted-foreground" />
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted-foreground mt-1">{description}</p>
      </div>
      {onClick ? (
        <ActionButton solid className="w-full" onClick={onClick}>
          {ctaLabel}
        </ActionButton>
      ) : (
        <ActionButton solid asChild className="w-full">
          <a href={href}>{ctaLabel}</a>
        </ActionButton>
      )}
    </div>
  );
}

interface MarketplaceErrorStateProps {
  tokenImage?: string | null;
  name: string;
  title: string;
  description: ReactNode;
  error?: string | null;
  txHash?: string | null;
  explorerUrl: string;
  onRetry?: () => void;
  onDone: () => void;
  doneLabel?: string;
}

export function MarketplaceErrorState({
  tokenImage,
  name,
  title,
  description,
  error,
  txHash,
  explorerUrl,
  onRetry,
  onDone,
  doneLabel,
}: MarketplaceErrorStateProps) {
  const t = useT();
  return (
    <div className="flex flex-col items-center gap-5 p-6 py-8">
      {tokenImage ? (
        <div className="relative">
          <div className="relative h-32 w-32 rounded-2xl overflow-hidden">
            <Image src={tokenImage} alt={name} fill sizes="128px" className="object-cover" unoptimized />
          </div>
          <div className="absolute -bottom-2 -right-2 h-9 w-9 rounded-full bg-destructive flex items-center justify-center border-2 border-background">
            <AlertCircle className="h-5 w-5 text-white" />
          </div>
        </div>
      ) : (
        <IconTile size="lg" destructive>
          <AlertCircle />
        </IconTile>
      )}
      <div className="text-center space-y-1 max-w-full">
        <p className="font-bold text-xl break-words">{title}</p>
        <p className="text-sm text-muted-foreground break-words">{description}</p>
      </div>
      {error ? (
        <Alert variant="destructive" className="text-left">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      {txHash && <MarketplaceTxLink txHash={txHash} explorerUrl={explorerUrl} />}
      <div className="flex w-full gap-2">
        {onRetry ? (
          <Button variant="soft" className="flex-1 h-11" onClick={onRetry}>
            {t("Try again")}
          </Button>
        ) : null}
        <Button className="flex-1 h-11" onClick={onDone}>{doneLabel ?? t("Close")}</Button>
      </div>
    </div>
  );
}

interface MarketplaceDialogHeroProps {
  tokenImage?: string | null;
  tokenName?: string;
  tokenId: string;
  fallbackIcon: ReactNode;
  badge?: ReactNode;
}

export function MarketplaceDialogHero({
  tokenImage,
  tokenName,
  tokenId,
  fallbackIcon,
  badge,
}: MarketplaceDialogHeroProps) {
  const name = tokenName || `Token #${tokenId}`;

  return (
    <div className="relative flex justify-center pt-6 shrink-0">
      <div className="relative h-32 w-32 rounded-2xl overflow-hidden bg-muted">
        {tokenImage ? (
          <Image src={tokenImage} alt={name} fill sizes="128px" className="object-cover" unoptimized />
        ) : (
          <div className="h-full w-full bg-muted flex items-center justify-center">
            {fallbackIcon}
          </div>
        )}
      </div>
      {badge}
    </div>
  );
}

interface OrderSummaryHeroProps {
  name: string;
  image?: string | null;
  subtitle?: ReactNode;
  tone?: "default" | "destructive";
  price?: { formatted: string | null; currency: string | null; decimals: number } | null;
  quantity?: number;
  usdTotal?: string | null;
}

export function OrderSummaryHero({
  name,
  image,
  subtitle,
  tone = "default",
  price: rawPrice,
  quantity = 1,
  usdTotal,
}: OrderSummaryHeroProps) {
  const price = rawPrice?.formatted && rawPrice.currency
    ? { formatted: rawPrice.formatted, currency: rawPrice.currency, decimals: rawPrice.decimals }
    : null;
  const unit = price ? parseFloat(price.formatted) : null;
  const showTotal = unit !== null && quantity > 1;
  const crypto = price
    ? formatDisplayPrice(showTotal ? (unit! * quantity).toFixed(price.decimals <= 6 ? 2 : 4) : price.formatted)
    : "";
  const stable = price ? isStableCurrency(price.currency) : false;
  const face = "font-[family-name:var(--font-display)] font-extrabold tracking-tight tabular-nums";

  return (
    <div>
      <div className="flex justify-center pt-6 shrink-0">
        <div className="relative h-32 w-32 rounded-2xl overflow-hidden bg-muted">
          {image ? (
            <Image src={image} alt={name} fill sizes="128px" className="object-cover" unoptimized />
          ) : (
            <div
              className={cn(
                "h-full w-full",
                tone === "destructive"
                  ? "bg-destructive/10"
                  : "bg-muted",
              )}
            />
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 px-5 pt-4 pb-1">
        <div className="min-w-0">
          <p className="font-bold text-lg leading-tight truncate">{name}</p>
          {subtitle ? <div className="mt-1 text-2xs font-medium text-muted-foreground">{subtitle}</div> : null}
        </div>
        {price ? (
          <div className="shrink-0 text-right">
            {usdTotal ? (
              <p className={cn(face, "text-2xl")}>{usdTotal}</p>
            ) : (
              <p className={cn("flex items-center gap-2 justify-end text-2xl", face)}>
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-foreground/[0.06]">
                  <CurrencyIcon symbol={price.currency} size={13} />
                </span>
                {crypto}
              </p>
            )}
            <p className="mt-0.5 inline-flex items-center justify-end gap-1.5 text-sm font-semibold text-muted-foreground">
              {usdTotal ? (
                <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-foreground/[0.06]">
                  <CurrencyIcon symbol={price.currency} size={10} />
                </span>
              ) : null}
              {usdTotal ? (stable ? price.currency : `${crypto} ${price.currency}`) : price.currency}
            </p>
            {showTotal ? (
              <p className="mt-0.5 text-2xs text-muted-foreground/60">
                {formatDisplayPrice(price.formatted)} × {quantity} {price.currency}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

interface CurrencyPickerProps {
  currencies: string[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function CurrencyPicker({ currencies, value, onChange, disabled }: CurrencyPickerProps) {
  return (
    <div className="flex flex-wrap gap-2 sm:flex-nowrap">
      {currencies.map((c) => (
        <button
          key={c}
          type="button"
          aria-pressed={value === c}
          onClick={() => onChange(c)}
          disabled={disabled}
          className={choiceClass(value === c, "flex-1 basis-[30%] sm:basis-0 sm:px-1")}
        >
          <CurrencyIcon symbol={c} size={18} className="shrink-0" />
          {c}
        </button>
      ))}
    </div>
  );
}

interface DurationPickerProps {
  options: ReadonlyArray<{ label: string; seconds: number }>;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}

export function DurationPicker({ options, value, onChange, disabled }: DurationPickerProps) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {options.map((opt) => (
        <button
          key={opt.label}
          type="button"
          aria-pressed={value === opt.seconds}
          onClick={() => onChange(opt.seconds)}
          disabled={disabled}
          className={choiceClass(value === opt.seconds)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

interface ListingAssetSummaryProps {
  name: string;
  image?: string | null;
  fallbackIcon: ReactNode;
  badge?: ReactNode;
}

export function ListingAssetSummary({ name, image, fallbackIcon, badge }: ListingAssetSummaryProps) {
  return (
    <div className="flex shrink-0 items-center gap-4 px-6 pb-1 pt-6 pr-14">
      <div className="relative h-[76px] w-[76px] shrink-0 overflow-hidden rounded-2xl bg-muted">
        {image ? (
          <Image src={image} alt={name} fill sizes="76px" className="object-cover" unoptimized />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-muted">
            {fallbackIcon}
          </div>
        )}
      </div>
      <div className="min-w-0 space-y-1.5">
        <p className="truncate text-xl font-semibold leading-tight">{name}</p>
        {badge}
      </div>
    </div>
  );
}

interface MarketplaceConfirmStepProps {
  summary?: ReactNode;
  description: string;
  error?: string | null;
  secondaryLabel: string;
  onSecondary: () => void;
  primaryLabel: string;
  onPrimary: () => void;
  primaryDisabled?: boolean;
  primaryIcon?: ReactNode;
  primaryVariant?: "default" | "destructive";
  footer?: ReactNode;
}

export function MarketplaceConfirmStep({
  summary,
  description,
  error,
  secondaryLabel,
  onSecondary,
  primaryLabel,
  onPrimary,
  primaryDisabled,
  primaryIcon,
  primaryVariant = "default",
  footer,
}: MarketplaceConfirmStepProps) {
  const primaryButton = primaryVariant === "destructive" ? (
    <Button
      variant="destructive"
      className="flex-1 h-11"
      disabled={primaryDisabled}
      onClick={onPrimary}
    >
      {primaryLabel}
    </Button>
  ) : (
    <ActionButton solid disabled={primaryDisabled} onClick={onPrimary} icon={primaryIcon} className="flex-1">
      {primaryLabel}
    </ActionButton>
  );

  return (
    <div className="px-6 pb-6 pt-3 space-y-4">
      {summary}
      <p className="text-sm text-muted-foreground">{description}</p>
      {error ? (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex gap-2 pt-1">
        <Button
          variant="soft"
          className="h-11 flex-1 gap-1.5"
          onClick={onSecondary}
        >
          {secondaryLabel}
        </Button>
        {primaryButton}
      </div>
      {footer}
    </div>
  );
}
