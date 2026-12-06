import type { ReactNode } from "react";
import { ChevronRight, ExternalLink } from "lucide-react";
import { IconTile } from "../icon-tile.js";

/** A choice in "Fund your account": a link opens in a new tab, a button opens here. */
export function FundingRow({ label, icon, href, onClick }: { label: string; icon: ReactNode; href?: string; onClick?: () => void }) {
  const className =
    "flex w-full items-center gap-3 rounded-2xl bg-foreground/[0.04] px-4 py-3 text-left transition-colors hover:bg-foreground/[0.08] active:bg-foreground/[0.1]";
  const body = (
    <>
      <IconTile size="sm">{icon}</IconTile>
      <span className="min-w-0 flex-1 text-sm font-semibold">{label}</span>
      {href ? <ExternalLink className="h-4 w-4 shrink-0 opacity-50" /> : <ChevronRight className="h-4 w-4 shrink-0 opacity-50" />}
    </>
  );
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {body}
    </a>
  ) : (
    <button onClick={onClick} className={className}>
      {body}
    </button>
  );
}
