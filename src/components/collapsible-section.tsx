"use client";

import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "../utils/cn.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";

interface CollapsibleSectionProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  icon: ReactNode;
  label: ReactNode;
  hint?: ReactNode;
  /** Fills the section with a brand colour, which also marks what is selected inside it. */
  tone?: "orange" | "rose";
  contentSpacing?: string;
  children: ReactNode;
}

export function CollapsibleSection({
  open,
  onOpenChange,
  icon,
  label,
  hint,
  tone,
  contentSpacing = "space-y-6",
  children,
}: CollapsibleSectionProps) {
  return (
    <Collapsible open={open} onOpenChange={onOpenChange}>
      <div className={cn("overflow-hidden rounded-2xl", tone ? `tone-${tone}` : "border-[1.5px] border-border")}>
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className="w-full flex items-center justify-between gap-3 px-4 py-4 text-left sm:px-5"
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-ring [&_svg]:h-[22px] [&_svg]:w-[22px]">{icon}</span>
              <span className="text-base font-semibold">{label}</span>
              {hint && <span className="text-sm text-muted-foreground font-normal">{hint}</span>}
            </div>
            <ChevronDown
              className={cn(
                "h-5 w-5 shrink-0 text-ring transition-transform",
                open && "rotate-180"
              )}
            />
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className={cn("px-4 pb-5 pt-1 sm:px-5", contentSpacing)}>
            {children}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}
