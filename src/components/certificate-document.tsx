"use client";

import type { ReactNode } from "react";
import { Award, Fingerprint } from "lucide-react";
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
export function SignatureLine({ label, value }: CertificateLine) {
  return (
    <div className="flex min-w-0 max-w-[14rem] flex-1 flex-col-reverse gap-1.5">
      <dt className={cn(CERTIFICATE_LABEL, "justify-center text-muted-foreground")}>{label}</dt>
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

/** The certificate's art as its emblem, with the brand seal on its corner. */
export function CertificateEmblem({ art, className, sizes, seal = "h-9 w-9" }: { art: CertificateArt; className: string; sizes: string; seal?: string }) {
  return (
    <div className="relative">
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
      <span aria-hidden className={cn("ml-certificate-seal absolute -bottom-2 -right-2 flex items-center justify-center rounded-full text-white ring-4 ring-card", seal)}>
        <Award className="h-1/2 w-1/2" />
      </span>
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
  /** Under the signatures, inside the frame. */
  footnote?: ReactNode;
}

/**
 * A certificate as a document: framed in the brand gradient, its kind on top, its art as an emblem with a seal,
 * the name, who it was presented to, what it is for, and the issuer and date on signature lines.
 */
export function CertificateDocument({ kind, art, name, recipient, description, signatures, footnote }: CertificateDocumentProps) {
  const t = useT();
  return (
    <article data-look="certificate" className="ml-certificate-frame mx-auto w-full max-w-3xl overflow-hidden rounded-3xl">
      <div className="panel m-2 flex flex-col items-center border border-border/60 px-5 py-8 text-center sm:m-3 sm:px-14 sm:py-12">
        <p className={cn(CERTIFICATE_LABEL, "text-brand-purple")}>{kind}</p>
        <div className="mt-6">
          <CertificateEmblem art={art} className="h-36 w-36 rounded-3xl sm:h-44 sm:w-44" sizes="176px" seal="h-11 w-11" />
        </div>
        <h1 className="mt-7 max-w-xl text-balance font-display text-3xl font-bold leading-tight sm:text-4xl">{name}</h1>
        {recipient ? (
          <div className="mt-5">
            <p className={cn(CERTIFICATE_LABEL, "justify-center text-muted-foreground")}>{t("Presented to")}</p>
            <p className="mt-1.5 text-xl font-semibold sm:text-2xl">{recipient}</p>
          </div>
        ) : null}
        {description ? <p className="mt-5 max-w-xl whitespace-pre-line text-balance text-sm leading-relaxed text-muted-foreground sm:text-base">{description}</p> : null}
        {signatures.length > 0 ? (
          <dl className="mt-9 flex w-full max-w-md justify-center gap-8 text-sm">
            {signatures.map((line) => (
              <SignatureLine key={line.label} {...line} />
            ))}
          </dl>
        ) : null}
        {footnote ? <div className="mt-7 flex flex-col items-center">{footnote}</div> : null}
      </div>
    </article>
  );
}
