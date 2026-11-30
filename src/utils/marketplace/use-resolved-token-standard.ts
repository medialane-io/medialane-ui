"use client";

import { useCollection } from "../use-collections.js";
import { resolveTokenStandard, type TokenStandard } from "./token-standard.js";


export function useResolvedTokenStandard(
  contractAddress: string | null,
  tokenStandard?: string | null
): {
  tokenStandard: TokenStandard;
  collectionStandard: string | null | undefined;
  isResolving: boolean;
} {

  const needsFetch = tokenStandard == null;
  const { collection, isLoading } = useCollection(needsFetch ? contractAddress : null);
  return {
    tokenStandard: resolveTokenStandard(tokenStandard, collection?.standard),
    collectionStandard: collection?.standard,
    isResolving: needsFetch && isLoading,
  };
}
