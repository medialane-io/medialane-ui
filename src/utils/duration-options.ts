"use client";

import { useMemo } from "react";
import { msg } from "../i18n/translate.js";
import { useT } from "../i18n/provider.js";

export const DURATION_OPTIONS = [
  { label: msg("1 Day"), seconds: 86400 },
  { label: msg("7 Days"), seconds: 604800 },
  { label: msg("30 Days"), seconds: 2592000 },
  { label: msg("6 Months"), seconds: 15552000 },
  { label: msg("1 Year"), seconds: 31536000 },
  { label: msg("2 Years"), seconds: 63072000 },
] as const;

export function useDurationOptions() {
  const t = useT();
  return useMemo(() => DURATION_OPTIONS.map((option) => ({ ...option, label: t(option.label) })), [t]);
}
