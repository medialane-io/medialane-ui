"use client";

import { useEffect, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { cn } from "../utils/cn.js";
import { FIELD, FIELD_HEIGHT } from "../utils/field-styles.js";
import type { OwnedAsset } from "./asset-picker.js";
import { AssetPickerCell, isSameAsset } from "./asset-picker-cell.js";
import { useT } from "../i18n/provider.js";

export interface AssetSearchPickerProps {

  search: (query: string) => Promise<OwnedAsset[]>;
  selected: OwnedAsset | null;
  onSelect: (asset: OwnedAsset) => void;
  placeholder?: string;
  className?: string;
}

export function AssetSearchPicker({
  search, selected, onSelect, placeholder = "Search for an asset or creator", className,
}: AssetSearchPickerProps) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<OwnedAsset[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setHasSearched(false);
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    const timer = setTimeout(() => {
      search(q)
        .then((assets) => {
          if (!cancelled) {
            setResults(assets);
            setHasSearched(true);
          }
        })
        .finally(() => {
          if (!cancelled) setIsLoading(false);
        });
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, search]);

  return (
    <div className={cn("space-y-3", className)}>
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className={cn(FIELD, FIELD_HEIGHT, "pl-11")}
        />
        {isLoading ? (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
        ) : null}
      </div>

      {query.trim().length > 0 && query.trim().length < 2 ? (
        <p className="text-xs text-muted-foreground text-center py-2">{t("Type 2 or more characters.")}</p>
      ) : null}

      {results.length > 0 ? (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-h-80 overflow-y-auto pr-0.5">
          {results.map((asset) => (
            <AssetPickerCell
              key={`${asset.contractAddress}-${asset.tokenId}`}
              asset={asset}
              active={isSameAsset(asset, selected)}
              onSelect={onSelect}
            />
          ))}
        </div>
      ) : hasSearched && !isLoading ? (
        <p className="text-xs text-muted-foreground text-center py-4">{t("No NFTs match \"{query}\".", { query: query.trim() })}</p>
      ) : null}
    </div>
  );
}
