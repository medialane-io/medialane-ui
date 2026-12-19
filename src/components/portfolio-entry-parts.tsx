"use client";

import { useState, type ReactNode } from "react";
import { Archive, Ban, Check, Fingerprint, Globe, Loader2, Share2 } from "lucide-react";
import Link from "./link.js";
import { AnimatedTokenMedia } from "./animated-token-media.js";
import { cn } from "../utils/cn.js";
import { shareOrCopy } from "../utils/share.js";
import { useT } from "../i18n/provider.js";

/** The pieces every portfolio card is built from, whatever the asset is. */

export interface Row {
  label: string;
  value: ReactNode;
}

export type Term = { label: string; state: "yes" | "no" | "place" };

/** The small caps a certificate or ticket prints its kind and fields in. */
export const LABEL = "flex items-center gap-1.5 text-2xs font-bold uppercase tracking-[0.14em]";

export interface EntryMediaProps {
  href: string;
  name: string;
  image: string | null;
  animationUrl: string | null;
  live: boolean;
  indexing: boolean;
}

/** What each layout gets: the asset's media and link, whether it is archived, and the owner's actions, if any. */
export interface EntryCommon {
  media: EntryMediaProps;
  archived: boolean;
  actions: ReactNode;
}

/** The asset's media, linking to the asset; the layout sizes and shapes it. */
export function EntryMedia({ href, name, image, animationUrl, live, indexing, className, sizes }: EntryMediaProps & { className: string; sizes: string }) {
  const t = useT();
  return (
    <Link
      href={href}
      aria-label={name}
      className={cn("relative block shrink-0 overflow-hidden bg-foreground/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", className)}
    >
      <AnimatedTokenMedia
        image={image}
        animationUrl={animationUrl}
        live={live}
        alt={name}
        mode="fill"
        sizes={sizes}
        className="object-cover"
        fallback={<div className="absolute inset-0 bg-muted" />}
      />
      {indexing && (
        <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-black/50 py-1 text-2xs text-white/80 backdrop-blur-sm">
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
          {t("Indexing…")}
        </span>
      )}
    </Link>
  );
}

export function EntryTitle({ href, name, className }: { href: string; name: string; className?: string }) {
  return (
    <h3 className={cn("line-clamp-2 font-bold leading-snug", className)}>
      <Link href={href} className="underline-offset-4 focus-visible:underline">
        {name}
      </Link>
    </h3>
  );
}

/** Shares the asset's link, or copies it where the device can't share. */
export function ShareButton({ href, name }: { href: string; name: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const result = await shareOrCopy(name, typeof window === "undefined" ? href : `${window.location.origin}${href}`);
    if (result === "copied") {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };
  return (
    <button
      type="button"
      aria-label={copied ? t("Link copied") : t("Share")}
      onClick={() => void share()}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {copied ? <Check className="h-4 w-4" aria-hidden /> : <Share2 className="h-4 w-4" aria-hidden />}
    </button>
  );
}

/** Facts as label and value on one line. */
export function FactList({ rows, className }: { rows: Row[]; className?: string }) {
  if (rows.length === 0) return null;
  return (
    <dl className={cn("space-y-2 text-sm", className)}>
      {rows.map((row) => (
        <div key={row.label} className="flex min-w-0 items-baseline justify-between gap-4">
          <dt className="shrink-0 text-muted-foreground">{row.label}</dt>
          <dd className="min-w-0 truncate text-right font-medium">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The link to the details a card leaves out. */
export function MoreDetails({ href, count }: { href: string; count: number }) {
  const t = useT();
  if (count <= 0) return null;
  return (
    <Link href={href} className="mt-2 block w-fit text-xs font-semibold text-brand-purple underline-offset-4 focus-visible:underline">
      {t("+{count} more", { count })}
    </Link>
  );
}

const TERM_ICON = { yes: Check, no: Ban, place: Globe } as const;

/** What the license lets others do, in plain words. */
export function RightsSection({ rights, terms, className }: { rights: string; terms: Term[]; className?: string }) {
  const t = useT();
  return (
    <section data-rights className={className}>
      <h4 className="text-sm text-muted-foreground">{t("Rights")}</h4>
      <p className="mt-1 text-sm font-medium leading-snug">{rights}</p>
      {terms.length > 0 && (
        <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
          {terms.map((term) => {
            const Icon = TERM_ICON[term.state];
            return (
              <li key={term.label} data-term={term.state} className={cn("flex min-w-0 items-start gap-1.5 leading-4", term.state === "no" ? "text-muted-foreground" : "text-foreground")}>
                <Icon className={cn("h-3.5 w-3.5 shrink-0", term.state === "no" && "opacity-70")} aria-hidden />
                <span className="min-w-0 break-words">{term.state === "place" ? term.label : t(term.label)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function BoundNote({ className }: { className?: string }) {
  const t = useT();
  return (
    <p className={cn("flex items-center gap-1.5 text-xs text-muted-foreground", className)}>
      <Fingerprint className="h-3.5 w-3.5 shrink-0 text-brand-purple" aria-hidden />
      {t("Bound to this account. It can't be sent or sold.")}
    </p>
  );
}

export function ArchivedLabel() {
  const t = useT();
  return (
    <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
      <Archive className="h-3.5 w-3.5 shrink-0" aria-hidden />
      {t("Archived")}
    </p>
  );
}
