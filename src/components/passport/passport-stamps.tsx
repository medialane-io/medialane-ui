"use client";

import { Check } from "lucide-react";
import type { ApiPassportStamp } from "@medialane/sdk";
import { cn } from "../../utils/cn.js";
import { shortenAddress } from "../../utils/address.js";
import { stampLook } from "../../utils/passport-stamp.js";
import { useImageUrl } from "../../utils/use-image-url.js";
import { useT } from "../../i18n/provider.js";
import Link from "../link.js";
import { StampMark } from "./stamp-mark.js";

export const stampName = (stamp: Pick<ApiPassportStamp, "name" | "contractAddress">) => stamp.name || shortenAddress(stamp.contractAddress);

const LINES = Array.from({ length: 38 }, (_, k) =>
  `M-10,${k * 13 - 30}${Array.from({ length: 11 }, (_, i) => ` q20,${((i % 2 ? -1 : 1) * (16 + 9 * Math.sin(k / 2.4))).toFixed(2)} 40,0`).join("")}`,
);

/** A page of the passport: every stamp it can have, inked when it is held. */
export function StampPage({ stamps, held, className }: { stamps: ApiPassportStamp[]; held: readonly string[]; className?: string }) {
  return (
    <div className={cn("ml-passport-page p-4", className)}>
      <svg aria-hidden className="absolute inset-0 h-full w-full text-brand-purple opacity-[.16]" viewBox="0 0 360 400" preserveAspectRatio="xMidYMid slice">
        {LINES.map((d) => <path key={d} d={d} fill="none" stroke="currentColor" strokeWidth=".7" />)}
      </svg>
      <div className="relative flex flex-wrap justify-center gap-1">
        {stamps.map((stamp) => (
          <StampMark key={stamp.contractAddress} address={stamp.contractAddress} name={stampName(stamp)} held={held.includes(stamp.contractAddress)} className="w-[31%] max-w-32" />
        ))}
      </div>
    </div>
  );
}

const DOTS = 12;

export interface PassportProgressProps {
  stamps: readonly Pick<ApiPassportStamp, "contractAddress">[];
  held: readonly string[];
  required: number;
  className?: string;
}

export function PassportProgress({ stamps, held, required, className }: PassportProgressProps) {
  const t = useT();
  const complete = held.length >= required;
  return (
    <div className={cn("flex items-center gap-2", className)}>
      {stamps.length <= DOTS ? (
        <span className="flex gap-1" aria-hidden>
          {stamps.map(({ contractAddress }) => {
            const has = held.includes(contractAddress);
            return (
              <span
                key={contractAddress}
                className={cn("h-2.5 w-2.5 rounded-full", !has && "border border-muted-foreground/50")}
                style={has ? { background: `hsl(var(--brand-${stampLook(contractAddress).ink}))` } : undefined}
              />
            );
          })}
        </span>
      ) : (
        <span className="h-2 w-24 overflow-hidden rounded-full bg-muted" aria-hidden>
          <span className="block h-full rounded-full bg-brand-purple" style={{ width: `${Math.min(100, (held.length / required) * 100)}%` }} />
        </span>
      )}
      <span className="text-xs font-medium text-muted-foreground">
        {complete ? t("Complete") : t("{held} of {required} stamps", { held: held.length, required })}
      </span>
    </div>
  );
}

/** The stamps as a list, each linking to its event. */
export function StampList({ stamps, held }: { stamps: ApiPassportStamp[]; held: readonly string[] }) {
  const t = useT();
  const resolveImage = useImageUrl();
  return (
    <ul className="divide-y divide-border/60">
      {stamps.map((stamp) => {
        const image = resolveImage(stamp.image, { width: 128 });
        return (
          <li key={stamp.contractAddress}>
            <Link href={`/collections/starknet/${stamp.contractAddress}`} className="flex items-center gap-3 py-3">
              {image ? <img src={image} alt="" className="h-10 w-10 rounded-xl object-cover" /> : <span className="h-10 w-10 rounded-xl bg-muted" />}
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{stampName(stamp)}</span>
              {held.includes(stamp.contractAddress) && (
                <span className="flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <Check className="h-3.5 w-3.5" aria-hidden />
                  {t("Stamped")}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
