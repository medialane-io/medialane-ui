"use client";

import type { ApiPassportCollection } from "@medialane/sdk";
import { cn } from "../../utils/cn.js";
import { shortenAddress } from "../../utils/address.js";
import { useImageUrl } from "../../utils/use-image-url.js";
import type { T } from "../../i18n/make-t.js";
import { useT } from "../../i18n/provider.js";
import Link from "../link.js";

export type ListedCollection = Pick<ApiPassportCollection, "contractAddress" | "name" | "image">;

export const collectionName = (collection: Pick<ListedCollection, "name" | "contractAddress">) => collection.name || shortenAddress(collection.contractAddress);

/** What completes a passport, in a sentence. */
export const goalText = (t: T, goal: number, collections: number) =>
  collections === 1
    ? t.plural("Collect {count} NFT from this collection.", "Collect {count} NFTs from this collection.", goal)
    : t.plural("Collect any {count} NFT from these collections.", "Collect any {count} NFTs from these collections.", goal);

export function CollectionImage({ collection, className }: { collection: ListedCollection; className?: string }) {
  const url = useImageUrl()(collection.image, { width: 256 });
  const shape = cn("aspect-square rounded-xl", className);
  return url ? (
    <img src={url} alt="" className={cn(shape, "object-cover")} />
  ) : (
    <span aria-hidden className={cn(shape, "flex items-center justify-center bg-muted text-lg font-bold text-muted-foreground")}>{[...(collection.name ?? "")][0]}</span>
  );
}

const LINES = Array.from({ length: 38 }, (_, k) =>
  `M-10,${k * 13 - 30}${Array.from({ length: 11 }, (_, i) => ` q20,${((i % 2 ? -1 : 1) * (16 + 9 * Math.sin(k / 2.4))).toFixed(2)} 40,0`).join("")}`,
);

/** A page of the passport: its collections, in color once the person holds something from them. `held` is null while nobody's is known. */
export function PassportCollections({ collections, held, className }: { collections: ListedCollection[]; held: readonly number[] | null; className?: string }) {
  const t = useT();
  return (
    <div className={cn("ml-passport-page p-4", className)}>
      <svg aria-hidden className="absolute inset-0 h-full w-full text-brand-purple opacity-[.16]" viewBox="0 0 360 400" preserveAspectRatio="xMidYMid slice">
        {LINES.map((d) => <path key={d} d={d} fill="none" stroke="currentColor" strokeWidth=".7" />)}
      </svg>
      <ul className="relative flex flex-wrap justify-center gap-3">
        {collections.map((collection, i) => {
          const name = collectionName(collection);
          const count = held?.[i] ?? 0;
          return (
            <li key={collection.contractAddress} className="w-[30%] max-w-32">
              <Link
                href={`/collections/starknet/${collection.contractAddress}`}
                aria-label={count > 0 ? t("{name}, {count} collected", { name, count }) : name}
                className="relative block space-y-1.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <CollectionImage collection={collection} className={cn("w-full", held && count === 0 && "opacity-50 grayscale")} />
                {count > 0 && (
                  <span aria-hidden className="absolute -right-1.5 -top-3 flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-purple px-1.5 text-xs font-bold tabular-nums text-white">{count}</span>
                )}
                <span className="block truncate text-center text-xs font-medium">{name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const DOTS = 12;

export interface PassportProgressProps {
  held: number;
  goal: number;
  complete: boolean;
  className?: string;
}

export function PassportProgress({ held, goal, complete, className }: PassportProgressProps) {
  const t = useT();
  return (
    <div className={cn("flex items-center gap-2", className)}>
      {goal <= DOTS ? (
        <span className="flex gap-1" aria-hidden>
          {Array.from({ length: goal }, (_, i) => <span key={i} className={cn("h-2.5 w-2.5 rounded-full", i < held ? "bg-brand-purple" : "border border-muted-foreground/50")} />)}
        </span>
      ) : (
        <span className="h-2 w-24 overflow-hidden rounded-full bg-muted" aria-hidden>
          <span className="block h-full rounded-full bg-brand-purple" style={{ width: `${Math.min(100, (held / goal) * 100)}%` }} />
        </span>
      )}
      <span className="text-xs font-medium text-muted-foreground">{complete ? t("Complete") : t("{held} of {goal} collected", { held, goal })}</span>
    </div>
  );
}
