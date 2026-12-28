import * as z from "zod";
import { msg } from "../../i18n/translate.js";
import { FIELD_LIMITS } from "../../utils/field-limits.js";
import { positiveIntegerField, webLinkField } from "../../utils/launchpad-rules.js";
import { licenseTermsSchema, MAX_ROYALTY_PERCENT } from "../../utils/license-terms.js";
import { IP_TYPES } from "../../data/ip.js";

export const editionMintSchema = z.object({
  value: positiveIntegerField(msg("Number of copies required")),
  recipient: z
    .string()
    .min(1, msg("Add the wallet address to send to"))
    .regex(/^0x[0-9a-fA-F]+$/, msg("Enter a valid Starknet address")),
  name: z.string().min(1, msg("Name required")).max(FIELD_LIMITS.name),
  description: z.string().max(FIELD_LIMITS.description).optional(),
  external_url: webLinkField(),
  ipType: z.enum(IP_TYPES),
  license: licenseTermsSchema,
  royalty: z.number().min(0).max(MAX_ROYALTY_PERCENT),
});

export type EditionMintValues = z.infer<typeof editionMintSchema>;
