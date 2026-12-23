import * as React from "react";
import { cn } from "../utils/cn.js";

export type StatusTone = "ok" | "warn" | "muted";

export const STATUS_DOT: Record<StatusTone, string> = {
  ok: "bg-emerald-500",
  warn: "bg-yellow-500",
  muted: "bg-muted-foreground/50",
};

export interface StatusPillProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: StatusTone;
}

/** The state of an account setting: a coloured dot and its name. Reads on any surface. */
export function StatusPill({ tone = "muted", className, children, ...props }: StatusPillProps) {
  return (
    <span
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-foreground/[0.07] px-2.5 py-1 text-xs font-medium text-foreground",
        className,
      )}
      {...props}
    >
      <span aria-hidden className={cn("h-1.5 w-1.5 shrink-0 rounded-full", STATUS_DOT[tone])} />
      {children}
    </span>
  );
}
