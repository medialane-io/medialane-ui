"use client";

import type { ReactNode } from "react";
import { Award } from "lucide-react";
import { cn } from "../utils/cn.js";
import { BoundNote, EntryMedia, EntryTitle, FactList, LABEL, ShareButton, type EntryCommon, type Row } from "./portfolio-entry-parts.js";

export interface CertificateLayoutProps extends EntryCommon {
  /** Certificate or Credential, printed on top. */
  kind: string | null;
  collection: ReactNode;
  /** Who issued it and when, each on its signature line. */
  signatures: Row[];
  extras: Row[];
  more: ReactNode;
  bound: boolean;
}

/**
 * A certificate or credential in the portfolio, laid out as a certificate: a brand-gradient frame, its kind on top,
 * the art as an emblem with a seal, the name and collection, and the issuer and date on signature lines. It carries no license.
 */
export function CertificateLayout({ media, archived, actions, kind, collection, signatures, extras, more, bound }: CertificateLayoutProps) {
  return (
    <article data-look="certificate" className="ml-certificate-frame flex min-w-0 flex-col overflow-hidden rounded-2xl">
      <div className="panel relative m-2 flex flex-1 flex-col items-center justify-center border border-border/60 px-5 pb-6 pt-5 text-center sm:m-3 sm:px-8">
        {!archived && (
          <div className="absolute right-3 top-3">
            <ShareButton href={media.href} name={media.name} />
          </div>
        )}
        {kind && <p className={cn(LABEL, "text-brand-purple")}>{kind}</p>}
        <div className="relative mt-4">
          <EntryMedia {...media} className="h-28 w-28 rounded-2xl sm:h-32 sm:w-32" sizes="128px" />
          <span aria-hidden className="ml-certificate-seal absolute -bottom-2 -right-2 flex h-9 w-9 items-center justify-center rounded-full text-white ring-4 ring-card">
            <Award className="h-4 w-4" />
          </span>
        </div>
        <EntryTitle href={media.href} name={media.name} className="mt-5 max-w-md font-display text-xl sm:text-2xl" />
        {collection && <p className="mt-1 max-w-full text-sm text-muted-foreground">{collection}</p>}
        {signatures.length > 0 && (
          <dl className="mt-6 flex w-full max-w-sm justify-center gap-6 text-sm">
            {signatures.map((row) => (
              <Signature key={row.label} {...row} />
            ))}
          </dl>
        )}
        <FactList rows={extras} className="mt-5 w-full max-w-sm text-left" />
        {more}
        {bound && <BoundNote className="mt-5" />}
      </div>
      {actions && <footer className="space-y-3 p-3 pt-1 sm:px-5 sm:pb-4 sm:pt-1">{actions}</footer>}
    </article>
  );
}

/** What was signed, over a rule, with its label beneath. */
function Signature({ label, value }: Row) {
  return (
    <div className="flex min-w-0 max-w-[12rem] flex-1 flex-col-reverse gap-1.5">
      <dt className={cn(LABEL, "justify-center text-muted-foreground")}>{label}</dt>
      <dd className="truncate border-b border-foreground/20 pb-1.5 font-medium">{value}</dd>
    </div>
  );
}
