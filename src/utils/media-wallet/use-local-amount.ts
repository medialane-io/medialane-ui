"use client";

import { useFormat } from "../../i18n/use-format.js";

/** Writes a plain decimal such as "12.5" with the reader's decimal mark. Digits are never rounded or grouped. */
export function useLocalAmount(): (amount: string) => string {
  const mark = useFormat().number(0.5, { minimumFractionDigits: 1 }).charAt(1);
  return (amount) => amount.replace(".", mark);
}
