"use client";

import type { LucideIcon } from "lucide-react";
import { useT } from "../i18n/provider.js";

export interface ClaimRailProps {
  /** Defaults to "What is included". */
  title?: string;

  included?: { icon: LucideIcon; title: string; desc: string }[];

  steps: string[];
}

const HEADING = "text-xl font-bold tracking-tight text-foreground";

export function ClaimRail({ title, included, steps }: ClaimRailProps) {
  const t = useT();
  return (
    <div className="space-y-10 pt-6">
      {included && included.length > 0 && (
        <section>
          <h2 className={HEADING}>{title ?? t("What is included")}</h2>
          <ul className="mt-2 divide-y divide-border">
            {included.map(({ icon: Icon, title, desc }) => (
              <li key={title} className="flex items-start gap-3.5 py-4">
                <Icon className="h-6 w-6 shrink-0 text-brand-blue dark:text-foreground" aria-hidden />
                <div className="min-w-0">
                  <p className="text-base font-semibold leading-6 text-foreground">{title}</p>
                  <p className="text-sm leading-relaxed text-muted-foreground">{desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className={HEADING}>{t("How it works")}</h2>
        <ol className="mt-5">
          {steps.map((label, i) => (
            <li key={label} className="relative flex items-start gap-3.5 pb-6 last:pb-0">
              {i < steps.length - 1 && <span className="absolute bottom-0 left-4 top-8 w-px bg-border" aria-hidden />}
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-brand-blue text-sm font-semibold tabular-nums text-brand-blue dark:border-border dark:text-foreground">
                {i + 1}
              </span>
              <span className="pt-1 text-base leading-6 text-foreground">{label}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
