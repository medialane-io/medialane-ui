"use client";

import Link from "../link.js";
import { Skeleton } from "../skeleton.js";
import { STATUS_DOT } from "../status-pill.js";
import { cn } from "../../utils/cn.js";
import { accountStatus, type StatusInput } from "../../utils/settings-status.js";
import { useLocale, useT } from "../../i18n/provider.js";
import { STATUS_TEXT } from "./settings-shell.js";

export function AccountStatus(props: StatusInput) {
  const t = useT();
  const locale = useLocale();
  const { headline, lines } = accountStatus(props, t, locale);

  const headlineBody = headline ? (
    <span className="flex items-center gap-2">
      <span className={cn("h-2 w-2 shrink-0 rounded-full", STATUS_DOT[headline.tone])} />
      <span className="text-sm font-medium text-foreground">{headline.text}</span>
    </span>
  ) : (
    <Skeleton className="h-4 w-44" />
  );

  return (
    <div className="space-y-4 rounded-2xl border border-border/60 bg-card p-5">
      <div>
        <p className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">{t("Account status")}</p>
        <div className="mt-2">
          {headline?.href ? (
            <Link href={headline.href} className="hover:underline">
              {headlineBody}
            </Link>
          ) : (
            headlineBody
          )}
        </div>
      </div>

      <dl className="divide-y divide-border/60 border-t border-border/60">
        {lines.map((line) => (
          <div key={line.id} className="flex items-baseline justify-between gap-3 py-2.5">
            <dt className="text-xs text-muted-foreground">{line.label}</dt>
            <dd className="min-w-0 text-right text-sm text-foreground">
              {line.value === null ? (
                <Skeleton className="ml-auto h-4 w-28" />
              ) : (
                <>
                  <span className="break-all">{line.value}</span>
                  {line.note ? <span className={cn("ml-1.5 text-xs", STATUS_TEXT[line.note.tone])}>· {line.note.text}</span> : null}
                  {line.action ? (
                    <Link href={line.action.href} className="ml-2 text-xs font-medium text-primary hover:underline">
                      {line.action.label} ›
                    </Link>
                  ) : null}
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
