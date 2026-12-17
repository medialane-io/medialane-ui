"use client";

import type { ReactNode } from "react";
import { Bot, DollarSign, GitBranch, Globe } from "lucide-react";
import { licenseSummary } from "../utils/license-summary.js";
import { useT } from "../i18n/provider.js";
import { msg } from "../i18n/translate.js";
import { Pill } from "./panel.js";

type AssetAttribute = { trait_type?: string; value?: string };

/** The license's terms as short pills: commercial use, remixing, AI training and territory. Labels are catalog keys; territory is the asset's own text. */
export function licensePills(attributes: AssetAttribute[]): { icon: ReactNode; label: string }[] {
  const get = (key: string) =>
    attributes.find((a) => a.trait_type?.toLowerCase() === key.toLowerCase())?.value;

  const commercialRaw = get("Commercial Use");
  const derivatives = (get("Derivatives") ?? "").toLowerCase();
  const ai = (get("AI Policy") ?? get("AI & Data Mining") ?? "").toLowerCase();
  const territory = get("Territory");

  const pills: { icon: ReactNode; label: string }[] = [];
  if (commercialRaw) {
    pills.push({
      icon: <DollarSign className="h-3.5 w-3.5" />,
      label: commercialRaw.toLowerCase() === "yes" ? msg("Commercial use") : msg("Non-commercial"),
    });
  }
  if (derivatives) {
    pills.push({
      icon: <GitBranch className="h-3.5 w-3.5" />,
      label: derivatives === "not allowed" ? msg("No remixing") : msg("Remixable"),
    });
  }
  if (ai) {
    pills.push({
      icon: <Bot className="h-3.5 w-3.5" />,
      label: ai.includes("not") ? msg("No AI training") : msg("AI allowed"),
    });
  }
  if (territory) {
    pills.push({ icon: <Globe className="h-3.5 w-3.5" />, label: territory });
  }
  return pills;
}

export function AssetLicenseSummary({ attributes }: { attributes: AssetAttribute[] }) {
  const t = useT();
  const summary = licenseSummary(attributes);
  if (!summary) return null;
  const pills = licensePills(attributes);
  return (
    <div className="space-y-2.5">
      <p className="text-2xs font-medium text-muted-foreground">{t("License")}</p>
      <p className="text-base font-medium leading-relaxed text-foreground/90">{summary}</p>
      {pills.length > 0 ? (
        <div className="flex flex-wrap gap-2 pt-0.5">
          {pills.map((pill) => (
            <Pill key={pill.label}>
              {pill.icon}
              {t(pill.label)}
            </Pill>
          ))}
        </div>
      ) : null}
    </div>
  );
}
