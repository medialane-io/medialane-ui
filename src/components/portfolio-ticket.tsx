"use client";

import type { ReactNode } from "react";
import { Ticket } from "lucide-react";
import { Pill } from "./panel.js";
import { cn } from "../utils/cn.js";
import type { WindowStatus } from "../utils/event-window.js";
import { msg } from "../i18n/translate.js";
import { useT } from "../i18n/provider.js";
import { ArchivedLabel, EntryMedia, EntryTitle, LABEL, ShareButton, type EntryCommon, type Row } from "./portfolio-entry-parts.js";

const STATUS: Partial<Record<WindowStatus, string>> = {
  upcoming: msg("Upcoming"),
  active: msg("Happening now"),
  ended: msg("Ended"),
};

export interface TicketLayoutProps extends EntryCommon {
  kind: string | null;
  status: WindowStatus;
  /** The event's fields: when it starts and ends, who organizes it, its collection. */
  fields: Row[];
  more: ReactNode;
  /** The event's start as the stub prints it; null when the ticket has no date. */
  stub: { month: string; day: string; time: string } | null;
  /** How many of these tickets the holder has. */
  held: string;
}

/**
 * A ticket in the portfolio, laid out as a ticket: its kind and where the event stands, the event's fields beside the art,
 * and past a perforation, a stub with the event date and how many are held. It carries no license.
 */
export function TicketLayout({ media, archived, actions, kind, status, fields, more, stub, held }: TicketLayoutProps) {
  const t = useT();
  const statusLabel = STATUS[status];
  return (
    <article data-look="ticket" className="flex min-w-0 flex-col rounded-2xl border border-border/60 bg-card">
      <div className="flex flex-1 flex-col sm:flex-row">
        <div className="flex min-w-0 flex-1 gap-3 p-3 sm:gap-4 sm:p-4">
          <EntryMedia {...media} className="h-24 w-24 self-start rounded-xl sm:h-36 sm:w-36" sizes="(max-width: 640px) 96px, 144px" />
          <div className="min-w-0 flex-1">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                {archived && <ArchivedLabel />}
                {kind && (
                  <p className={cn(LABEL, "text-brand-rose")}>
                    <Ticket className="h-3.5 w-3.5" aria-hidden />
                    {kind}
                  </p>
                )}
                <EntryTitle href={media.href} name={media.name} className="mt-1 text-lg" />
              </div>
              {!archived && <ShareButton href={media.href} name={media.name} />}
            </div>
            {statusLabel && (
              <Pill color={status === "active" ? "blue" : undefined} className="mt-2 bg-muted">
                {t(statusLabel)}
              </Pill>
            )}
            {fields.length > 0 && (
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                {fields.map((row) => (
                  <div key={row.label} className="min-w-0">
                    <dt className={cn(LABEL, "text-muted-foreground")}>{row.label}</dt>
                    <dd className="mt-0.5 break-words font-medium">{row.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {more}
          </div>
        </div>

        <div aria-hidden className="ml-ticket-perforation" />

        <div data-stub className="flex items-center justify-between gap-3 px-4 py-3 text-center sm:w-28 sm:flex-col sm:justify-center sm:gap-3 sm:px-3 sm:py-4">
          {stub ? (
            <div className="flex items-baseline gap-2 sm:flex-col sm:items-center sm:gap-0.5">
              <span className={cn(LABEL, "text-brand-rose")}>{stub.month}</span>
              <span className="font-display text-3xl font-bold leading-none tabular-nums">{stub.day}</span>
              <span className="text-xs text-muted-foreground">{stub.time}</span>
            </div>
          ) : (
            <Ticket className="h-6 w-6 text-brand-rose" aria-hidden />
          )}
          <div className="sm:w-full sm:border-t sm:border-border/60 sm:pt-3">
            <p className={cn(LABEL, "justify-center text-muted-foreground")}>{t("Tickets")}</p>
            <p className="text-lg font-bold tabular-nums">{held}</p>
          </div>
        </div>
      </div>

      {actions && <footer className="space-y-3 border-t border-border/60 p-3 sm:px-5 sm:py-4">{actions}</footer>}
    </article>
  );
}
