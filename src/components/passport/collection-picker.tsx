"use client";

import { useState } from "react";
import useSWR from "swr";
import { Loader2, Plus } from "lucide-react";
import { parsePassportCode, readPassportCollection } from "@medialane/sdk/starknet";
import { Input } from "../input.js";
import { Skeleton } from "../skeleton.js";
import { CollectionImage, collectionName, type ListedCollection } from "./passport-collections.js";
import { describeError } from "../../utils/describe-error.js";
import { isSameAddress } from "../../utils/same-address.js";
import { useCollectionsByOwner } from "../../utils/use-collections.js";
import { useDebouncedValue } from "../../utils/use-debounced-value.js";
import { useMedialaneClient } from "../../utils/use-medialane-client.js";
import { useSearch } from "../../utils/use-search.js";
import { useT } from "../../i18n/provider.js";

const RESULTS = 20;

function useFoundCollections(owner: string | null, text: string): { found: ListedCollection[]; isLoading: boolean } {
  const client = useMedialaneClient();
  const address = parsePassportCode(text.match(/0x[0-9a-fA-F]{40,64}/)?.[0] ?? "");
  const mine = useCollectionsByOwner(owner);
  const search = useSearch(address ? "" : text, { limit: RESULTS });
  const onchain = useSWR(address ? ["passport-collection", address] : null, () => readPassportCollection(client.provider, address!), { shouldRetryOnError: false });
  if (address) return { found: [{ contractAddress: address, name: onchain.data?.name ?? null, image: null }], isLoading: onchain.isLoading };
  if (text) return { found: search.results?.collections ?? [], isLoading: search.isLoading };
  return { found: mine.collections.filter((collection) => collection.standard !== "ERC1155"), isLoading: mine.isLoading };
}

export interface CollectionPickerProps {
  /** Whose collections are offered first. */
  owner: string | null;
  /** Already chosen, so not offered again. */
  chosen: readonly string[];
  onChoose: (collection: ListedCollection) => void;
}

/** Any collection: one's own, one found by name, or one pasted by address. The chain says whether a passport can read it. */
export function CollectionPicker({ owner, chosen, onChoose }: CollectionPickerProps) {
  const t = useT();
  const client = useMedialaneClient();
  const [text, setText] = useState("");
  const query = useDebouncedValue(text.trim(), 300);
  const { found, isLoading } = useFoundCollections(owner, query);
  const [checking, setChecking] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const offered = found.filter((collection) => !chosen.some((address) => isSameAddress(address, collection.contractAddress)));

  const choose = async (collection: ListedCollection) => {
    setProblem(null);
    setChecking(collection.contractAddress);
    try {
      const readable = await readPassportCollection(client.provider, collection.contractAddress);
      if (!readable) return setProblem(t("This one can't be in a passport."));
      setText("");
      onChoose({ contractAddress: collection.contractAddress, name: collection.name ?? readable.name, image: collection.image });
    } catch (err) {
      setProblem(describeError(err).message);
    } finally {
      setChecking(null);
    }
  };

  return (
    <div className="space-y-2">
      <Input type="search" aria-label={t("Find a collection")} placeholder={t("Name or address")} value={text} onChange={(event) => { setText(event.target.value); setProblem(null); }} />
      {isLoading ? (
        <Skeleton className="h-28 w-full rounded-xl" />
      ) : offered.length === 0 ? (
        query && <p className="p-2 text-sm text-muted-foreground">{t("No collection found.")}</p>
      ) : (
        <ul className="max-h-80 space-y-1 overflow-y-auto">
          {offered.map((collection) => (
            <li key={collection.contractAddress}>
              <button
                type="button"
                disabled={!!checking}
                onClick={() => void choose(collection)}
                className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <CollectionImage collection={collection} className="h-10 w-10" />
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{collectionName(collection)}</span>
                {checking === collection.contractAddress ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Plus className="h-4 w-4 text-muted-foreground" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      )}
      {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
    </div>
  );
}
