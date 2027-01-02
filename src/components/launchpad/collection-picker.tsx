"use client";

import { useState } from "react";
import { Boxes, Check, ChevronDown, Plus } from "lucide-react";
import type { ApiCollection } from "@medialane/sdk";
import Image from "../image.js";
import Link from "../link.js";
import { Input } from "../input.js";
import { Skeleton } from "../skeleton.js";
import { Popover, PopoverContent, PopoverTrigger } from "../popover.js";
import { cn } from "../../utils/cn.js";
import { useImageUrl } from "../../utils/use-image-url.js";
import { useT } from "../../i18n/provider.js";
import type { T } from "../../i18n/make-t.js";
import { useFormat, type Format } from "../../i18n/use-format.js";
import { ActionButton } from "../action-button.js";

export interface CollectionPickerProps {
  collections: ApiCollection[];
  loading: boolean;
  value: string;
  onChange: (id: string) => void;
  newCollectionHref: string;
}

function label(col: ApiCollection) {
  return col.name || col.symbol || `Collection #${col.collectionId}`;
}

function works(col: ApiCollection, t: T, intl: Format) {
  return col.totalSupply != null ? t.plural("{count} NFT", "{count} NFTs", col.totalSupply, { count: intl.number(col.totalSupply) }) : t("Empty");
}

function Thumb({ image, size }: { image: string | null | undefined; size: "sm" | "md" }) {
  const url = useImageUrl()(image);
  return (
    <div className={cn("relative rounded-xl overflow-hidden bg-muted shrink-0", size === "md" ? "h-14 w-14" : "h-10 w-10")}>
      {url ? (
        <Image src={url} alt="" fill unoptimized className="object-cover" />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <Boxes className="h-4 w-4 text-muted-foreground/40" />
        </div>
      )}
    </div>
  );
}

export function CollectionPicker({ collections, loading, value, onChange, newCollectionHref }: CollectionPickerProps) {
  const t = useT();
  const intl = useFormat();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  if (loading) return <Skeleton className="h-[78px] rounded-2xl" />;

  if (collections.length === 0) {
    return (
      <div className="space-y-4 rounded-2xl bg-muted p-6 text-center">
        <p className="text-sm text-muted-foreground">{t("New collections appear within a minute.")}</p>
        <ActionButton asChild className="border-[1.5px] border-input bg-background hover:bg-background hover:border-ring">
          <Link href={newCollectionHref}>
            <Plus className="h-4 w-4" />
            {t("Create first collection")}
          </Link>
        </ActionButton>
      </div>
    );
  }

  const selected = collections.find((c) => c.collectionId === value) ?? null;
  const filtered = query.trim() ? collections.filter((c) => label(c).toLowerCase().includes(query.trim().toLowerCase())) : collections;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-expanded={open}
          className="flex w-full items-center gap-3.5 rounded-2xl border-[1.5px] border-border bg-background p-2.5 pr-4 text-left transition-colors hover:border-input focus-visible:border-ring focus-visible:outline-none"
        >
          <Thumb image={selected?.image} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold truncate">{selected ? label(selected) : t("Choose a collection")}</p>
            <p className="text-sm text-muted-foreground">{selected ? works(selected, t, intl) : t("Where this NFT will live")}</p>
          </div>
          <span className="flex items-center gap-1 text-sm font-medium text-muted-foreground shrink-0">
            {t("Change")}
            <ChevronDown className="h-3.5 w-3.5" />
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        {collections.length > 5 && (
          <div className="border-b border-border p-2">
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Search collections…")} className="h-11" />
          </div>
        )}
        <div className="max-h-64 overflow-y-auto p-1">
          {filtered.length === 0 ? (
            <p className="px-3 py-4 text-center text-sm text-muted-foreground">{t("No collection found.")}</p>
          ) : (
            filtered.map((col) => (
              <button
                key={col.collectionId!}
                type="button"
                onClick={() => {
                  onChange(col.collectionId!);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-2xl px-2 py-2 text-left transition-colors hover:bg-muted/60"
              >
                <Thumb image={col.image} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{label(col)}</p>
                  <p className="text-xs text-muted-foreground">{works(col, t, intl)}</p>
                </div>
                {value === col.collectionId && <Check className="h-4 w-4 text-ring shrink-0" />}
              </button>
            ))
          )}
        </div>
        <div className="border-t border-border p-1">
          <Link
            href={newCollectionHref}
            className="flex items-center gap-2 rounded-2xl px-2 py-2 text-sm font-medium text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
          >
            <Plus className="h-4 w-4" />
            {t("New collection")}
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
