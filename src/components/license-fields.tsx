"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { AI_POLICIES, DERIVATIVES_OPTIONS, LICENSE_TYPES } from "../data/ip.js";
import { useT } from "../i18n/provider.js";
import { cn } from "../utils/cn.js";
import { ATTRIBUTION_OPTIONS, COMMERCIAL_USE_OPTIONS, MAX_ROYALTY_PERCENT, withLicenseType, type LicenseTerms } from "../utils/license-terms.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import { ToggleGroup } from "./create-form-primitives.js";
import { Input } from "./input.js";
import { Label } from "./label.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";

export interface LicenseFieldsProps {
  value: LicenseTerms;
  onChange: (terms: LicenseTerms) => void;
  tone?: "brand" | "neutral";
  /** More fields for the advanced options, such as the royalty. */
  advanced?: ReactNode;
}

export function LicenseFields({ value, onChange, tone, advanced }: LicenseFieldsProps) {
  const t = useT();
  const id = useId();
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const license = LICENSE_TYPES.find((l) => l.value === value.licenseType);

  const choice = <K extends "commercialUse" | "derivatives" | "attribution" | "aiPolicy">(key: K, label: string, options: readonly LicenseTerms[K][]) => (
    <div className="space-y-2">
      <Label>{label}</Label>
      <ToggleGroup tone={tone} value={value[key]} options={options} onChange={(v) => onChange({ ...value, [key]: v })} />
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor={`${id}-license`}>{t("License")}</Label>
        <Select value={value.licenseType} onValueChange={(v) => onChange(withLicenseType(value, v))}>
          <SelectTrigger id={`${id}-license`}><SelectValue /></SelectTrigger>
          <SelectContent>{LICENSE_TYPES.map((l) => <SelectItem key={l.value} value={l.value}>{t(l.label)}</SelectItem>)}</SelectContent>
        </Select>
        {license && <p className="text-xs text-muted-foreground">{t(license.description)}</p>}
      </div>
      {choice("commercialUse", t("Commercial use"), COMMERCIAL_USE_OPTIONS)}
      {choice("derivatives", t("Derivatives"), DERIVATIVES_OPTIONS)}
      {choice("attribution", t("Attribution"), ATTRIBUTION_OPTIONS)}
      <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
        <CollapsibleTrigger asChild>
          <button type="button" className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
            <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", advancedOpen && "rotate-180")} />
            {t("Advanced options")}
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-4 pt-3">
          <div className="space-y-2">
            <Label htmlFor={`${id}-territory`}>{t("Territory")}</Label>
            <Input id={`${id}-territory`} placeholder={t("Worldwide")} value={value.geographicScope} onChange={(e) => onChange({ ...value, geographicScope: e.target.value })} />
          </div>
          {choice("aiPolicy", t("AI & data mining"), AI_POLICIES)}
          {advanced}
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}

export function RoyaltyInput({ value, onChange, ...props }: { value: number; onChange: (percent: number) => void; id?: string; placeholder?: string }) {
  return (
    <Input
      type="number"
      min={0}
      max={MAX_ROYALTY_PERCENT}
      step={0.5}
      placeholder="0"
      {...props}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
    />
  );
}
