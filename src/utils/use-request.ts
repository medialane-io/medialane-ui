"use client";

import { useCallback, useState } from "react";
import { MedialaneApiError } from "@medialane/sdk";
import { msg } from "../i18n/translate.js";
import { describeError } from "./describe-error.js";

const TRY_AGAIN = msg("We couldn't check this right now. Please try again in a moment.");

/** Runs one request at a time and keeps its error, for actions that send no transaction. */
export function useRequest() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (work: () => Promise<void>): Promise<boolean> => {
    setBusy(true);
    setError(null);
    try {
      await work();
      return true;
    } catch (err) {
      setError(err instanceof MedialaneApiError && err.status === 503 ? TRY_AGAIN : describeError(err).message);
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  return { busy, error, run };
}
