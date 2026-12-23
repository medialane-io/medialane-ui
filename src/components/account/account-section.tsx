"use client";

import type { ElementType, ReactNode } from "react";
import { cn } from "../../utils/cn.js";
import { StatusPill, type StatusTone } from "../status-pill.js";

export interface AccountSectionProps {
  icon: ElementType;
  title: string;
  description?: string;
  /** A short state shown beside the title, such as "Ready". */
  status?: string;
  statusTone?: StatusTone;
  destructive?: boolean;
  className?: string;
  /** The section's controls. */
  children?: ReactNode;
}

/** One card of account settings: what it is, its state, and its controls at the bottom. */
export function AccountSection({
  icon: Icon,
  title,
  description,
  status,
  statusTone,
  destructive,
  className,
  children,
}: AccountSectionProps) {
  return (
    <div
      className={cn("flex min-w-0 flex-col gap-4 rounded-2xl p-5", destructive ? "bg-destructive/10" : "bg-muted", className)}
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Icon aria-hidden className={cn("h-5 w-5 shrink-0", destructive ? "text-destructive" : "text-foreground")} />
          <h3 className="text-base font-bold text-foreground">{title}</h3>
          {status ? <StatusPill tone={statusTone} className="ml-auto">{status}</StatusPill> : null}
        </div>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children ? <div className="mt-auto space-y-4 empty:hidden">{children}</div> : null}
    </div>
  );
}
