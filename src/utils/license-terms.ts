import * as z from "zod";
import { AI_POLICIES, DERIVATIVES_OPTIONS, LICENSE_TYPES } from "../data/ip.js";
import { msg } from "../i18n/translate.js";

export const COMMERCIAL_USE_OPTIONS = ["Yes", "No"] as const;
export const ATTRIBUTION_OPTIONS = ["Required", "Not Required"] as const;
export const MAX_ROYALTY_PERCENT = 50;

/** The license an asset is created with, named as its metadata expects. */
export const licenseTermsSchema = z.object({
  licenseType: z.string().min(1, msg("License required")),
  commercialUse: z.enum(COMMERCIAL_USE_OPTIONS),
  derivatives: z.enum(DERIVATIVES_OPTIONS),
  attribution: z.enum(ATTRIBUTION_OPTIONS),
  geographicScope: z.string(),
  aiPolicy: z.enum(AI_POLICIES),
});

export type LicenseTerms = z.infer<typeof licenseTermsSchema>;

export const DEFAULT_LICENSE: LicenseTerms = {
  licenseType: "CC BY-SA",
  commercialUse: "Yes",
  derivatives: "Share-Alike",
  attribution: "Required",
  geographicScope: "Worldwide",
  aiPolicy: "Allowed",
};

/** Choosing a license sets the terms it defines and leaves the others as they are. */
export function withLicenseType(terms: LicenseTerms, licenseType: string): LicenseTerms {
  const license = LICENSE_TYPES.find((l) => l.value === licenseType);
  if (!license) return { ...terms, licenseType };
  const { commercialUse, derivatives, attribution } = license;
  return { ...terms, licenseType, commercialUse, derivatives, attribution };
}

export function royaltyBps(percent: number): number {
  return Math.round(percent * 100);
}
