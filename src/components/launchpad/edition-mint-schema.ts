import * as z from "zod";
import { msg } from "../../i18n/translate.js";
import { assetDetailsSchema, positiveIntegerField } from "../../utils/launchpad-rules.js";
import { licenseTermsSchema, MAX_ROYALTY_PERCENT } from "../../utils/license-terms.js";
import { IP_TYPES } from "../../data/ip.js";

export const editionMintSchema = assetDetailsSchema.extend({
  value: positiveIntegerField(msg("Number of copies required")),
  recipient: z
    .string()
    .min(1, msg("Add the wallet address to send to"))
    .regex(/^0x[0-9a-fA-F]+$/, msg("Enter a valid Starknet address")),
  ipType: z.enum(IP_TYPES),
  license: licenseTermsSchema,
  royalty: z.number().min(0).max(MAX_ROYALTY_PERCENT),
});

export type EditionMintValues = z.infer<typeof editionMintSchema>;
