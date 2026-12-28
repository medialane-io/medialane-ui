"use client";

import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import { useT } from "../../i18n/provider.js";

export interface ValueProp {
  label: string;
  icon: LucideIcon;
}

function Track({ items, hidden }: { items: ValueProp[]; hidden?: boolean }) {
  const t = useT();
  return (
    <div className="flex shrink-0 gap-4" aria-hidden={hidden || undefined}>
      {items.map(({ label, icon: Icon }) => (
        <div
          key={label}
          className="flex aspect-[3/4] w-[200px] shrink-0 flex-col items-center justify-center gap-3 rounded-2xl border border-border/50 bg-card/50 p-6 text-center"
        >
          <Icon className="h-7 w-7 text-primary" />
          <span className="text-sm font-medium text-foreground">{t(label)}</span>
        </div>
      ))}
    </div>
  );
}

/** What the app offers, scrolling by in a loop. Labels are translated with the app's own catalog. */
export function ValuePropCarousel({ items }: { items: ValueProp[] }) {
  const [paused, setPaused] = useState(false);

  return (
    <div
      className="value-prop-fade overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div className="value-prop-track flex w-max gap-4" data-paused={paused}>
        <Track items={items} />
        <Track items={items} hidden />
      </div>
    </div>
  );
}
