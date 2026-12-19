"use client";

import type { ReactNode } from "react";
import { ArrowUpRight, Fingerprint } from "lucide-react";
import Link from "./link.js";
import { AnimatedTokenMedia } from "./animated-token-media.js";
import { cn } from "../utils/cn.js";
import { useT } from "../i18n/provider.js";

/** The small caps a certificate prints its kind, fields and signature labels in. */
export const CERTIFICATE_LABEL = "flex items-center gap-1.5 text-2xs font-bold uppercase tracking-[0.14em]";

export interface CertificateLine {
  label: string;
  value: ReactNode;
}

/** What was signed, over a rule, with its label beneath — a certificate's signature line. Goes inside a `<dl>`. */
export function SignatureLine({ label, value, align = "center" }: CertificateLine & { align?: "center" | "start" }) {
  return (
    <div className="flex min-w-0 max-w-[14rem] flex-1 flex-col-reverse gap-1.5">
      <dt className={cn(CERTIFICATE_LABEL, "text-muted-foreground", align === "center" ? "justify-center" : "justify-start")}>{label}</dt>
      <dd className="truncate border-b border-foreground/20 pb-1.5 font-medium">{value}</dd>
    </div>
  );
}

export interface CertificateArt {
  image: string | null;
  animationUrl?: string | null;
  live?: boolean;
  alt: string;
}

/** The certificate's art. */
export function CertificateEmblem({ art, className, sizes }: { art: CertificateArt; className: string; sizes: string }) {
  return (
    <div className={cn("relative overflow-hidden bg-foreground/[0.04]", className)}>
      <AnimatedTokenMedia
        image={art.image}
        animationUrl={art.animationUrl ?? null}
        live={art.live}
        alt={art.alt}
        mode="fill"
        sizes={sizes}
        className="object-cover"
        fallback={<div className="absolute inset-0 bg-muted" />}
      />
    </div>
  );
}

/** Says, in plain words, that a certificate stays with the account it was issued to. */
export function NonTransferableNote({ className, short = false }: { className?: string; short?: boolean }) {
  const t = useT();
  return (
    <p className={cn("flex items-start gap-1.5 text-xs text-muted-foreground", className)}>
      <Fingerprint className="mt-px h-3.5 w-3.5 shrink-0 text-brand-purple" aria-hidden />
      <span>
        <span className="font-semibold text-foreground">{t("Non-transferable")}</span>
        {" · "}
        {short ? t("It stays with this account and can't be sold or given away.") : t("It stays with the account it was issued to and can't be sold or given away.")}
      </span>
    </p>
  );
}

export interface CertificateDocumentProps {
  /** Certificate or Credential, printed on top. */
  kind: string;
  art: CertificateArt;
  name: string;
  /** Who it was presented to; left out where there is no one recipient, as on the collection's page. */
  recipient?: ReactNode;
  description?: string | null;
  /** Who issued it and when, or how many received it, each on its signature line. */
  signatures: CertificateLine[];
  /** Under the signatures: notes such as when it was received and that it can't be passed on. */
  footnote?: ReactNode;
  /** What can be done with it, such as claiming, closing the certificate's text. */
  action?: ReactNode;
  /** The collection that issues it, heading the certificate's text like the name of an institution. */
  issuer?: { name: string; image: string | null; href: string };
}

/**
 * A certificate as a landscape document, framed in the brand gradient: its art large on one side,
 * and on the other its kind, name, who it was presented to, what it is for, and the issuer and date on signature lines.
 * On phones the art sits on top.
 */
export function CertificateDocument({ kind, art, name, recipient, description, signatures, footnote, action, issuer }: CertificateDocumentProps) {
  const t = useT();
  return (
    <article data-look="certificate" className="ml-certificate-frame mx-auto w-full max-w-6xl overflow-hidden rounded-3xl">
      <div className="panel m-2 grid border border-border/60 sm:m-3 lg:grid-cols-2">
        <div className="p-3 pb-5 sm:p-5 sm:pb-7 lg:pb-5">
          <CertificateEmblem art={art} className="aspect-square w-full rounded-2xl" sizes="(max-width: 1024px) 100vw, 576px" />
        </div>
        <div className="flex min-w-0 flex-col justify-center px-5 pb-8 sm:px-8 lg:py-12 lg:pl-6 lg:pr-12">
          {issuer ? (
            <Link
              href={issuer.href}
              className="group mb-7 flex w-fit max-w-full items-center gap-3 rounded-2xl border border-border/60 bg-background/60 py-2 pl-2 pr-4 transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {issuer.image ? <img src={issuer.image} alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover" /> : null}
              <span className={cn("min-w-0", !issuer.image && "pl-2")}>
                <span className={cn(CERTIFICATE_LABEL, "text-muted-foreground")}>{t("Collection")}</span>
                <span className="block truncate font-semibold">{issuer.name}</span>
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
            </Link>
          ) : null}
          <p className={cn(CERTIFICATE_LABEL, "text-brand-purple")}>{kind}</p>
          <h1 className="mt-3 text-balance font-display text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">{name}</h1>
          {recipient ? (
            <div className="mt-6">
              <p className={cn(CERTIFICATE_LABEL, "text-muted-foreground")}>{t("Presented to")}</p>
              <p className="mt-1.5 truncate text-xl font-semibold sm:text-2xl">{recipient}</p>
            </div>
          ) : null}
          {description ? <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground sm:text-base">{description}</p> : null}
          {signatures.length > 0 ? (
            <dl className="mt-8 flex w-full max-w-md gap-8 text-sm">
              {signatures.map((line) => (
                <SignatureLine key={line.label} {...line} align="start" />
              ))}
            </dl>
          ) : null}
          {footnote ? <div className="mt-7 flex flex-col items-start">{footnote}</div> : null}
          {action ? <div className="mt-7 w-full max-w-sm">{action}</div> : null}
        </div>
      </div>
    </article>
  );
}
