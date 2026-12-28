"use client";

import { useEffect, useRef } from "react";

/** Fills a field with a suggestion that keeps up with its source until someone types their own value. */
export function useSuggestion(current: string | undefined, suggestion: string, apply: (value: string) => void) {
  const last = useRef("");
  useEffect(() => {
    if (!suggestion || (current && current !== last.current)) return;
    last.current = suggestion;
    if (current !== suggestion) apply(suggestion);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new suggestion may write; clearing the field must stick
  }, [suggestion]);
}
