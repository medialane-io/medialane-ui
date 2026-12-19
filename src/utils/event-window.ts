/** Where a dated window — an event, a membership — stands now: not started, open, over, or with no dates at all. */
export type WindowStatus = "upcoming" | "active" | "ended" | "always";

/** `start` and `end` in seconds; either may be missing. */
export function windowStatus(start: number | null | undefined, end: number | null | undefined, now = Date.now() / 1000): WindowStatus {
  if (start == null && end == null) return "always";
  if (start != null && now < start) return "upcoming";
  if (end != null && now >= end) return "ended";
  return "active";
}
