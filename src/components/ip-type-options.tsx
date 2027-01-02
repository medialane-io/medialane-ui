"use client";

import { SelectContent, SelectItem } from "./select.js";
import { IP_TYPES, type IPType } from "../data/ip.js";
import { IP_TYPE_ICONS } from "../data/ip-type-icons.js";
import { IP_TYPE_DATA_MAP } from "../data/ip-types.js";
import { BRAND } from "../data/brand.js";
import { cn } from "../utils/cn.js";
import { useT } from "../i18n/provider.js";

function TypeLabel({ type }: { type: IPType }) {
  const t = useT();
  const Icon = IP_TYPE_ICONS[type];
  const color = IP_TYPE_DATA_MAP[type.toLowerCase()]!.colorClass;
  return (
    <span className="flex items-center gap-3">
      <Icon className={cn("h-5 w-5 shrink-0", color, color === BRAND.blue.text && "dark:text-foreground")} aria-hidden />
      {t(type)}
    </span>
  );
}

export function IpTypeOptions() {
  return (
    <SelectContent>
      {IP_TYPES.map((type) => (
        <SelectItem key={type} value={type}><TypeLabel type={type} /></SelectItem>
      ))}
    </SelectContent>
  );
}
