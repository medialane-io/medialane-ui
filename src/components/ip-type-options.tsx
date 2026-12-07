"use client";

import { SelectContent, SelectItem } from "./select.js";
import { IP_TYPES } from "../data/ip.js";
import { useT } from "../i18n/provider.js";

export function IpTypeOptions() {
  const t = useT();
  return (
    <SelectContent>
      {IP_TYPES.map((type) => (
        <SelectItem key={type} value={type}>{t(type)}</SelectItem>
      ))}
    </SelectContent>
  );
}
