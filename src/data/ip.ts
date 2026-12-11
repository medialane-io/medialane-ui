import { msg } from "../i18n/translate.js";

export const IP_TYPES = [
  "Audio",
  "Art",
  "Documents",
  "NFT",
  "Video",
  "Photography",
  "Posts",
  "Publications",
  "RWA",
] as const;

export type IPType = (typeof IP_TYPES)[number];

export interface LicenseType {
  value: string;
  label: string;
  description: string;
  commercialUse: "Yes" | "No";
  derivatives: "Allowed" | "Not Allowed" | "Share-Alike";
  attribution: "Required" | "Not Required";
}

export const LICENSE_TYPES: LicenseType[] = [
  {
    value: "All Rights Reserved",
    label: msg("All Rights Reserved"),
    description: msg("No permissions granted beyond viewing."),
    commercialUse: "No",
    derivatives: "Not Allowed",
    attribution: "Required",
  },
  {
    value: "CC0",
    label: msg("Creative Commons Zero, Public Domain (CC0)"),
    description: msg("Free for any use."),
    commercialUse: "Yes",
    derivatives: "Allowed",
    attribution: "Not Required",
  },
  {
    value: "CC BY",
    label: msg("Creative Commons Attribution (CC BY)"),
    description: msg("Free to use commercially with attribution."),
    commercialUse: "Yes",
    derivatives: "Allowed",
    attribution: "Required",
  },
  {
    value: "CC BY-SA",
    label: msg("Creative Commons Attribution-ShareAlike (CC BY-SA)"),
    description: msg("Use with credit under the same license."),
    commercialUse: "Yes",
    derivatives: "Share-Alike",
    attribution: "Required",
  },
  {
    value: "CC BY-NC",
    label: msg("Creative Commons Attribution-NonCommercial (CC BY-NC)"),
    description: msg("Free for non-commercial use with attribution."),
    commercialUse: "No",
    derivatives: "Allowed",
    attribution: "Required",
  },
  {
    value: "CC BY-ND",
    label: msg("Creative Commons Attribution-NoDerivatives (CC BY-ND)"),
    description: msg("Share with credit and without changes."),
    commercialUse: "Yes",
    derivatives: "Not Allowed",
    attribution: "Required",
  },
  {
    value: "CC BY-NC-SA",
    label: msg("Creative Commons Attribution-NonCommercial-ShareAlike (CC BY-NC-SA)"),
    description: msg("Non-commercial use with credit under the same license."),
    commercialUse: "No",
    derivatives: "Share-Alike",
    attribution: "Required",
  },
  {
    value: "CC BY-NC-ND",
    label: msg("Creative Commons Attribution-NonCommercial-NoDerivatives (CC BY-NC-ND)"),
    description: msg("Non-commercial sharing without changes."),
    commercialUse: "No",
    derivatives: "Not Allowed",
    attribution: "Required",
  },
  {
    value: "MIT",
    label: msg("MIT License"),
    description: msg("Open source software license permitting reuse with attribution."),
    commercialUse: "Yes",
    derivatives: "Allowed",
    attribution: "Required",
  },
  {
    value: "Apache 2.0",
    label: msg("Apache License 2.0"),
    description: msg("Open source license with patent protection."),
    commercialUse: "Yes",
    derivatives: "Allowed",
    attribution: "Required",
  },
  {
    value: "Custom",
    label: msg("Custom license"),
    description: msg("Define your own terms in the description."),
    commercialUse: "No",
    derivatives: "Not Allowed",
    attribution: "Required",
  },
];

/**
 * The name to show for a stored license value, such as "CC BY-SA". Stored values never change;
 * only their display does. Unknown values, such as custom license text, are shown as they are.
 * Pass the result through the translator.
 */
export function licenseName(value: string | null | undefined): string {
  if (!value) return "";
  return LICENSE_TYPES.find((license) => license.value === value)?.label ?? value;
}

export const GEOGRAPHIC_SCOPES = [
  "Worldwide",
  "North America",
  "Europe",
  "Asia-Pacific",
  "Latin America",
  "Middle East & Africa",
] as const;

export const AI_POLICIES = ["Allowed", "Not Allowed", "Training Only"] as const;

export const DERIVATIVES_OPTIONS = ["Allowed", "Not Allowed", "Share-Alike"] as const;

export const LICENSE_TRAIT_TYPES = new Set([
  "License",
  "Commercial Use",
  "Derivatives",
  "Attribution",
  "Territory",
  "AI Policy",
  "Royalty",
  "Standard",
  "Registration",
]);
