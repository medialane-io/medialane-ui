"use client";

import type { ReactNode } from "react";
import { useFormContext } from "react-hook-form";
import type { AssetDetails } from "../utils/launchpad-rules.js";
import { FIELD_LIMITS } from "../utils/field-limits.js";
import { useT } from "../i18n/provider.js";
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "./form.js";
import { Input } from "./input.js";
import { Textarea } from "./textarea.js";

export interface DetailsFieldsProps {
  namePlaceholder: string;
  descriptionPlaceholder: string;
  /** Collections also have a short code. */
  symbol?: { placeholder: string; hint: string };
  /** Fields between the description and the link, such as the cover image. */
  children?: ReactNode;
}

/** The name, description and link every creation form asks for. Reads its values from the surrounding form. */
export function DetailsFields({ namePlaceholder, descriptionPlaceholder, symbol, children }: DetailsFieldsProps) {
  const t = useT();
  const { control } = useFormContext<AssetDetails & { symbol: string }>();
  const optional = <span className="text-muted-foreground font-normal">{t("(optional)")}</span>;

  return (
    <>
      <FormField control={control} name="name" render={({ field }) => (
        <FormItem>
          <FormLabel>{t("Name")}</FormLabel>
          <FormControl><Input placeholder={namePlaceholder} {...field} /></FormControl>
          <FormMessage />
        </FormItem>
      )} />
      {symbol && (
        <FormField control={control} name="symbol" render={({ field }) => (
          <FormItem>
            <FormLabel>{t("Short code")}</FormLabel>
            <FormControl>
              <Input placeholder={symbol.placeholder} maxLength={FIELD_LIMITS.symbol} {...field} onChange={(e) => field.onChange(e.target.value.toUpperCase())} />
            </FormControl>
            <FormDescription>{symbol.hint}</FormDescription>
            <FormMessage />
          </FormItem>
        )} />
      )}
      <FormField control={control} name="description" render={({ field }) => (
        <FormItem>
          <FormLabel>{t("Description")} {optional}</FormLabel>
          <FormControl><Textarea placeholder={descriptionPlaceholder} rows={3} {...field} /></FormControl>
          <FormMessage />
        </FormItem>
      )} />
      {children}
      <FormField control={control} name="link" render={({ field }) => (
        <FormItem>
          <FormLabel>{t("Link")} {optional}</FormLabel>
          <FormControl><Input placeholder="https://…" {...field} /></FormControl>
          <FormMessage />
        </FormItem>
      )} />
    </>
  );
}
