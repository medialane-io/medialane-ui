"use client";

import type { ReactNode } from "react";
import { Bot, DollarSign, ExternalLink, GitBranch, Globe, Percent, Scale, UserCheck } from "lucide-react";
import { IPTypeDisplay } from "./ip-type-display.js";
import { AddressDisplay } from "./address-display.js";
import { MarkdownText } from "./markdown-text.js";
import { licenseSummary } from "../utils/license-summary.js";
import { readLicense } from "../utils/license.js";
import { LICENSE_TYPES, licenseName } from "../data/ip.js";
import { useT } from "../i18n/provider.js";
import { Panel, type PanelColor } from "./panel.js";
import { BRAND } from "../data/brand.js";
import { cn } from "../utils/cn.js";
import { IconTile } from "./icon-tile.js";

interface AssetAttribute {
  trait_type?: string;
  value?: string;
}

interface AssetOverviewContentProps {
  attributes: AssetAttribute[];
  hasTemplateData: boolean;
  isDisplayAttr: (attribute: AssetAttribute) => boolean;
  content?: string | null;
  link?: string | null;
  /** Facts shown before the traits in Details, such as a collection's contract and issuer. */
  facts?: OverviewFact[];
}

const isAddressLike = (v?: unknown): boolean =>
  typeof v === "string" && /^0x[0-9a-fA-F]{16,}$/.test(v.trim());

/** A fact about an asset or collection: a small-caps label over its value. */
export interface OverviewFact {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
}

const FACT_LABEL = "flex items-start gap-1.5 text-2xs font-bold uppercase tracking-[0.14em] text-muted-foreground";

/** On wide screens, up to six facts share one row; more wrap four to a row. */
const WIDE_COLUMNS: Record<number, string> = { 1: "lg:grid-cols-1", 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5", 6: "lg:grid-cols-6" };

/** Facts laid out in columns, each a small-caps label over its value. Goes inside a panel. */
function FactGrid({ facts, className }: { facts: OverviewFact[]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-3", WIDE_COLUMNS[facts.length] ?? "lg:grid-cols-4", className)}>
      {facts.map((fact) => (
        <div key={fact.label} className="min-w-0">
          <dt className={FACT_LABEL}>
            {fact.icon}
            <span className="leading-snug">{fact.label}</span>
          </dt>
          <dd className="mt-2 truncate font-semibold text-foreground">{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

/**
 * What an asset's metadata says, in two panels of the same make: its details (any `facts` given first, then its traits),
 * and its rights — the license by name with what it allows in a sentence, then each term, and the Berne Convention note.
 */
export function AssetOverviewContent({
  attributes,
  hasTemplateData,
  isDisplayAttr,
  content,
  link,
  facts = [],
}: AssetOverviewContentProps) {
  const t = useT();
  const license = readLicense(attributes);
  const licenseType = license.type;
  const { commercialUse, derivatives, attribution, territory, aiPolicy, royalty } = license.raw;
  const summary = licenseSummary(attributes);
  const hasLicenseData = !!(licenseType || commercialUse || derivatives || attribution);
  const licenseDescription = LICENSE_TYPES.find((license) => license.value === licenseType)?.description;

  const terms: { icon: typeof Bot; label: string; value: string | null; tone: PanelColor }[] = [
    { icon: DollarSign, label: t("Commercial use"), value: commercialUse, tone: "orange" },
    { icon: GitBranch, label: t("Derivatives"), value: derivatives, tone: "rose" },
    { icon: UserCheck, label: t("Attribution"), value: attribution, tone: "maeve" },
    { icon: Globe, label: t("Territory"), value: territory, tone: "blue" },
    { icon: Bot, label: t("AI & data mining"), value: aiPolicy, tone: "purple" },
    { icon: Percent, label: t("Royalty"), value: royalty, tone: "orange" },
  ];
  const termFacts: OverviewFact[] = terms
    .filter((term) => !!term.value)
    .map(({ icon: Icon, label, value, tone }) => ({ label, value, icon: <Icon className={cn("mt-px h-3.5 w-3.5 shrink-0", BRAND[tone].text)} aria-hidden /> }));

  const details: OverviewFact[] = [
    ...facts,
    ...attributes.filter((attribute) => isDisplayAttr(attribute)).map((attribute) => ({
      label: attribute.trait_type ?? t("Trait"),
      value: isAddressLike(attribute.value) ? <AddressDisplay address={attribute.value!} chars={4} className="font-sans text-base" /> : attribute.value ?? "—",
    })),
  ];

  return (
    <div className="mt-4 space-y-8">
      {content ? (
        <Section title={t("Content")}>
          <MarkdownText text={content} />
        </Section>
      ) : null}

      {link ? (
        <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline">
          <ExternalLink className="h-3.5 w-3.5" />
          {t("Open link")}
        </a>
      ) : null}

      {hasTemplateData ? <IPTypeDisplay attributes={attributes} /> : null}

      {details.length > 0 ? (
        <Section title={t("Details")}>
          <Panel className="p-5 sm:p-6">
            <FactGrid facts={details} />
          </Panel>
        </Section>
      ) : null}

      {hasLicenseData ? (
        <Section title={t("Rights")}>
          <Panel className="p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <IconTile size="sm">
                <Scale />
              </IconTile>
              <div className="min-w-0">
                {licenseType ? <p className="font-display text-lg font-semibold leading-snug text-foreground sm:text-xl">{t(licenseName(licenseType))}</p> : null}
                {licenseDescription || summary ? (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {[licenseDescription ? t(licenseDescription) : null, summary].filter(Boolean).join(" ")}
                  </p>
                ) : null}
              </div>
            </div>
            {termFacts.length > 0 ? <FactGrid facts={termFacts} className="mt-6 border-t border-border/60 pt-6" /> : null}
            <p className="mt-6 text-xs text-muted-foreground">{t("Protected by the Berne Convention in 181 countries.")}</p>
          </Panel>
        </Section>
      ) : null}

      {!hasTemplateData && !hasLicenseData && details.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("No additional details available.")}</p>
      ) : null}
    </div>
  );
}
