import type { ReactNode } from "react";
import { ChevronRight, ExternalLink } from "lucide-react";
import { IconTile } from "../icon-tile.js";

const TILE = { money: "", guide: "bg-brand-maeve" } as const;

/**
 * A choice in "Fund your account", styled like the command menu: a link opens in a new
 * tab, a button opens here. `tone` colors the tile; "none" shows the icon without one.
 */
export function FundingRow({ label, icon, href, onClick, tone = "money" }: {
  label: string;
  icon: ReactNode;
  href?: string;
  onClick?: () => void;
  tone?: keyof typeof TILE | "none";
}) {
  const className =
    "flex w-full items-center gap-3.5 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-muted/70 active:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  const Arrow = href ? ExternalLink : ChevronRight;
  const body = (
    <>
      {tone === "none" ? (
        <span className="grid h-9 w-9 shrink-0 place-items-center [&_img]:h-8 [&_img]:w-8 [&_img]:object-contain [&_svg]:h-8 [&_svg]:w-8">{icon}</span>
      ) : (
        <IconTile size="sm" className={`h-9 w-9 [&_svg]:h-5 [&_svg]:w-5 ${TILE[tone]}`}>{icon}</IconTile>
      )}
      <span className="min-w-0 flex-1 text-balance text-[15px] font-medium leading-tight">{label}</span>
      <Arrow className="h-4 w-4 shrink-0 text-muted-foreground opacity-60" />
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

/** Funding rows, with their tiles lined up under the panel's title. */
export function FundingRows({ children }: { children: ReactNode }) {
  return <div className="-mx-2 -mb-2 flex flex-col">{children}</div>;
}
