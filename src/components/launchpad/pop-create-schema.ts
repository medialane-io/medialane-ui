import type { UseFormReturn } from "react-hook-form";
import * as z from "zod";
import { assetDetailsSchema, symbolField } from "../../utils/launchpad-rules.js";
import { msg } from "../../i18n/translate.js";

function parseDateTime(date: string, time: string): number | null {
  const timestamp = new Date(`${date}T${time}:00`).getTime();
  return Number.isNaN(timestamp) ? null : timestamp;
}

export const popCreateSchema = assetDetailsSchema
  .extend({
    symbol: symbolField(),
    claimEndDate: z.string().min(1, msg("Claim end date required")),
    claimEndTime: z.string().default("23:59"),
  })
  .superRefine((values, context) => {
    const claimEndTimestamp = parseDateTime(values.claimEndDate, values.claimEndTime);

    if (claimEndTimestamp === null) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["claimEndDate"],
        message: msg("Enter a valid claim end date and time"),
      });
      return;
    }

    if (claimEndTimestamp <= Date.now()) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["claimEndDate"],
        message: msg("Claim window must end in the future"),
      });
    }
  });

export type PopCreateValues = z.infer<typeof popCreateSchema>;
export type PopCreateForm = UseFormReturn<z.input<typeof popCreateSchema>, unknown, PopCreateValues>;
