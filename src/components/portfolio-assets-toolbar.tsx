"use client";

import { Search } from "lucide-react";
import { Input } from "./input.js";
import { ASSET_KIND_LABEL, type AssetKind } from "../utils/token-kind.js";
import { useT } from "../i18n/provider.js";
import { cn } from "../utils/cn.js";

export type PortfolioSort = "newest" | "name";

export interface PortfolioFilter {
  query: string;
  kind: AssetKind | "all";
  sort: PortfolioSort;
}

const CHIP = "rounded-full border px-3 py-1 text-xs font-medium transition-colors";

export function PortfolioAssetsToolbar({ filter, kinds, onChange }: { filter: PortfolioFilter; kinds: AssetKind[]; onChange: (next: PortfolioFilter) => void }) {
  const t = useT();
  const chip = (value: AssetKind | "all", label: string) => (
    <button
      key={value}
      type="button"
      aria-pressed={filter.kind === value}
      onClick={() => onChange({ ...filter, kind: value })}
      className={cn(CHIP, filter.kind === value ? "border-foreground bg-foreground text-background" : "border-border/60 text-muted-foreground hover:text-foreground")}
    >
      {label}
    </button>
  );

  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative sm:w-64">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          value={filter.query}
          onChange={(e) => onChange({ ...filter, query: e.target.value })}
          placeholder={t("Search by name")}
          aria-label={t("Search by name")}
          className="pl-9"
        />
      </div>
      {kinds.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {chip("all", t("All"))}
          {kinds.map((kind) => chip(kind, t(ASSET_KIND_LABEL[kind])))}
        </div>
      )}
      <select
        aria-label={t("Sort")}
        value={filter.sort}
        onChange={(e) => onChange({ ...filter, sort: e.target.value as PortfolioSort })}
        className="h-9 rounded-xl border border-border/60 bg-background px-3 text-sm sm:ml-auto"
      >
        <option value="newest">{t("Newest")}</option>
        <option value="name">{t("Name")}</option>
      </select>
    </div>
  );
}

export function applyPortfolioFilter<T extends { metadata?: { name?: string | null } | null }>(items: T[], filter: PortfolioFilter, kindOf: (item: T) => AssetKind): T[] {
  const query = filter.query.trim().toLowerCase();
  const kept = items.filter(
    (item) => (filter.kind === "all" || kindOf(item) === filter.kind) && (!query || (item.metadata?.name ?? "").toLowerCase().includes(query)),
  );
  return filter.sort === "name" ? [...kept].sort((a, b) => (a.metadata?.name ?? "").localeCompare(b.metadata?.name ?? "")) : kept;
}
