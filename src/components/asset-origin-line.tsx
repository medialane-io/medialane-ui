"use client";

import type { ReactNode } from "react";
import { profileHref } from "@medialane/sdk";
import { shortenAddress } from "../utils/address.js";
import type { AssetArrival, AssetFamily, AssetOrigin } from "@medialane/sdk/starknet";
import Link from "./link.js";
import { useCreatorProfile } from "../utils/use-profiles.js";
import { useT } from "../i18n/provider.js";
import { useFormat } from "../i18n/use-format.js";
import { msg } from "../i18n/translate.js";
import { cn } from "../utils/cn.js";
import { useMedialaneApp } from "./medialane-app.js";

const VERB: Record<Exclude<AssetFamily, "external">, string> = {
  "ip-nft": msg("Created by {name}"),
  edition: msg("Created by {name}"),
  pop: msg("Issued by {name}"),
  passport: msg("Created by {name}"),
  drop: msg("Released by {name}"),
  ticket: msg("Organized by {name}"),
  membership: msg("Organized by {name}"),
  license: msg("Licensed by {name}"),
};

const MARK = "\u2063";

/** Puts `node` where the translated sentence had `{name}`, so the whole sentence stays one catalog entry. */
function place(sentence: string, node: ReactNode) {
  const [before, after = ""] = sentence.split(MARK);
  return (
    <>
      {before}
      {node}
      {after}
    </>
  );
}

const sameAccount = (a: string | null | undefined, b: string | null | undefined) => {
  try {
    return !!a && !!b && BigInt(a) === BigInt(b);
  } catch {
    return false;
  }
};

/** The chain pads addresses to 64 digits; shown without the padding, as everywhere else in the app. */
const displayAddress = (address: string) => shortenAddress(`0x${BigInt(address).toString(16)}`);

/** An address the chain returned; a profile name, when there is one, is only its label. */
export function AccountName({ address, link }: { address: string; link: boolean }) {
  const { profile } = useCreatorProfile(address);
  const label = profile?.name || displayAddress(address);
  if (!link) return <span className="font-medium text-foreground">{label}</span>;
  return (
    <Link href={profileHref({ address })} className="font-medium text-foreground hover:underline">
      {label}
    </Link>
  );
}

/** Whether the origin has a creator sentence to show to `viewer`; the viewer's own asset needs its creation date. */
export function originShown(origin: AssetOrigin, viewer: string | null | undefined): boolean {
  if (origin.family === "external" || !origin.creator) return false;
  return !(sameAccount(origin.creator, viewer) && !origin.createdAt);
}

/** `links: false` inside something that is already a link, such as a card. */
export function AssetOriginLine({ origin, arrival, links = true, className }: { origin: AssetOrigin; arrival?: AssetArrival | null; links?: boolean; className?: string }) {
  const t = useT();
  const { walletAddress } = useMedialaneApp();
  const format = useFormat();
  const when = (seconds: number) => format.date(seconds * 1000, { day: "numeric", month: "short", year: "numeric" });
  const own = sameAccount(origin.creator, walletAddress);
  const showCreator = originShown(origin, walletAddress);
  if (!showCreator && !arrival) return null;

  return (
    <div className={cn("space-y-0.5 text-xs text-muted-foreground", className)}>
      {showCreator && (
        <p>
          {own ? (
            t("Created on {date}", { date: when(origin.createdAt!) })
          ) : (
            <>
              {place(t(VERB[origin.family as Exclude<AssetFamily, "external">], { name: MARK }), <AccountName address={origin.creator!} link={links} />)}
              {origin.createdAt ? ` · ${when(origin.createdAt)}` : null}
            </>
          )}
        </p>
      )}
      {arrival && <ArrivalLine arrival={arrival} links={links} />}
    </div>
  );
}

/** When the asset reached its holder, and from whom unless it was minted to them. */
export function ArrivalLine({ arrival, links = true, className }: { arrival: AssetArrival; links?: boolean; className?: string }) {
  const t = useT();
  const format = useFormat();
  const when = format.date(arrival.at * 1000, { day: "numeric", month: "short", year: "numeric" });
  return (
    <p className={className}>
      {arrival.minted
        ? t("Received on {date}", { date: when })
        : place(t("Received from {name} on {date}", { name: MARK, date: when }), <AccountName address={arrival.from} link={links} />)}
    </p>
  );
}
