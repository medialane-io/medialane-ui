"use client";

import { useId, type InputHTMLAttributes } from "react";

export const FUNDING_INPUT =
  "w-full rounded-2xl border border-border bg-foreground/[0.05] px-4 py-3 text-sm outline-none transition-colors focus:border-brand-purple";

export function FundingField({ label, ...input }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="px-1 text-xs font-semibold text-muted-foreground">{label}</label>
      <input id={id} className={FUNDING_INPUT} {...input} />
    </div>
  );
}
