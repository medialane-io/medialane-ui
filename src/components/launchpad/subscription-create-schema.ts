import * as z from "zod";
import { parseAmount } from "@medialane/sdk";
import { msg } from "../../i18n/translate.js";

export const USDC_DECIMALS = 6;

export const SUBSCRIPTION_PERIODS = [
  { days: 7, label: msg("Week") },
  { days: 30, label: msg("Month") },
  { days: 365, label: msg("Year") },
] as const;

export const contentUrlField = () =>
  z.string().trim().refine((value) => value.startsWith("https://") && URL.canParse(value), { message: msg("Must start with https://") });

export const subscriptionCreateSchema = z.object({
  title: z.string().trim().min(1, msg("Name required")).max(100, msg("Use a shorter name")),
  description: z.string().trim().max(2000, msg("Use a shorter description")),
  price: z.string().trim().regex(/^\d{1,9}(\.\d{1,6})?$/, msg("Enter a price in USDC")).refine((value) => Number(value) > 0, { message: msg("Enter a price in USDC") }),
  contentUrl: contentUrlField(),
  receivingAddress: z.string().trim().regex(/^0x[0-9a-fA-F]{50,64}$/, msg("Paste a Starknet address")),
});

export type SubscriptionCreateValues = z.infer<typeof subscriptionCreateSchema>;

export const usdcUnits = (price: string): string => parseAmount(price, USDC_DECIMALS);
