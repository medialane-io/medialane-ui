"use client";

import type { ReactNode } from "react";
import { Pill, panelTint } from "./panel.js";
import { NonTransferableNote, SignatureLine, SoulboundStamp } from "./certificate-document.js";
import { ArchivedLabel, EntryMedia, EntryTitle, FactList, type EntryCommon, type Row } from "./portfolio-entry-parts.js";

export interface CertificateLayoutProps extends EntryCommon {
  /** Certificate, or the asset's own type, printed on top; left out when there is none. */
  kind: string | null;
  /** Its number, printed opposite its kind, such as "No. 60". */
  serial: string | null;
  collection: ReactNode;
  /** Who issued it and when, each on its signature line. */
  signatures: Row[];
  extras: Row[];
  more: ReactNode;
  bound: boolean;
}

/**
 * A certificate in the portfolio, laid out like the certificate on its own page, at card size: framed in the brand gradient,
 * its art large on one side, and on the other its kind in a pill and its number, name and collection, and the issuer and date on signature lines
 * beside the soulbound stamp. On phones the art sits on top. It carries no license; sharing is on its page.
 */
export function CertificateLayout({ media, archived, actions, kind, serial, collection, signatures, extras, more, bound }: CertificateLayoutProps) {
  return (
    <article data-look="certificate" className="ml-certificate-frame flex min-w-0 flex-col overflow-hidden rounded-3xl">
      <div className="grid flex-1 gap-5 p-4 sm:grid-cols-[minmax(0,44%)_minmax(0,1fr)] sm:gap-6 sm:p-5">
        <EntryMedia {...media} className="aspect-square w-full rounded-2xl" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 44vw, 22vw" />
        <div className="flex min-w-0 flex-col sm:py-1">
          {archived && <ArchivedLabel />}
          {(kind || serial) && (
            <div className="flex items-center justify-between gap-3">
              {kind ? (
                <Pill color="purple" className="font-semibold" style={panelTint("purple")}>
                  {kind}
                </Pill>
              ) : (
                <span />
              )}
              {serial && <p className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">{serial}</p>}
            </div>
          )}
          <EntryTitle href={media.href} name={media.name} className="mt-2 text-balance font-display text-2xl" />
          {collection && <p className="mt-1 min-w-0 truncate text-sm text-muted-foreground">{collection}</p>}
          <FactList rows={extras} className="mt-4" />
          {more}
          {(signatures.length > 0 || bound) && (
            <div className="mt-auto flex items-end gap-5 pt-6">
              <dl className="flex min-w-0 max-w-[14rem] flex-1 flex-col gap-4 text-sm">
                {signatures.map((row) => (
                  <SignatureLine key={row.label} {...row} align="start" />
                ))}
              </dl>
              {bound && <SoulboundStamp className="h-20 w-20 sm:h-24 sm:w-24" />}
            </div>
          )}
        </div>
      </div>
      {bound && <NonTransferableNote className="px-4 sm:px-5" />}
      {actions && <footer className="px-4 pb-4 pt-3 sm:px-5 sm:pb-5">{actions}</footer>}
    </article>
  );
}
