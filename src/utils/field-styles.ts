import { cn } from "./cn.js";

/** The look every text field, text area and select shares. */
export const FIELD =
  "flex w-full rounded-xl border-[1.5px] border-input bg-background px-4 text-base font-medium text-foreground placeholder:font-normal placeholder:text-muted-foreground/70 focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

/** Forms set `--field-h` to make their fields taller. */
export const FIELD_HEIGHT = "h-[var(--field-h,3rem)]";

/** One option of several: a currency, a duration, yes or no. */
export function choiceClass(selected: boolean, className?: string) {
  return cn(
    "inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl border-[1.5px] px-2 py-2 text-center text-sm font-medium text-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
    selected ? "border-ring bg-ring/10 font-semibold" : "border-border bg-background hover:border-input",
    className,
  );
}
