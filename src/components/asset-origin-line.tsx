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

const VERB: Record<Exclude<AssetFamily, "external">, string> = {
  "ip-nft": msg("Created by {name}"),
  edition: msg("Created by {name}"),
  pop: msg("Issued by {name}"),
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

/** An address the chain returned; a profile name, when there is one, is only its label. */
function AccountName({ address }: { address: string }) {
  const { profile } = useCreatorProfile(address);
  return (
    <Link href={profileHref({ address })} className="font-medium text-foreground hover:underline">
      {profile?.name || shortenAddress(address)}
    </Link>
  );
}

export function AssetOriginLine({ origin, arrival, className }: { origin: AssetOrigin; arrival?: AssetArrival | null; className?: string }) {
  const t = useT();
  const format = useFormat();
  const when = (seconds: number) => format.date(seconds * 1000, { day: "numeric", month: "short", year: "numeric" });
  const showCreator = origin.family !== "external" && origin.creator;
  if (!showCreator && !arrival) return null;

  return (
    <div className={cn("space-y-0.5 text-xs text-muted-foreground", className)}>
      {showCreator && (
        <p>
          {place(t(VERB[origin.family as Exclude<AssetFamily, "external">], { name: MARK }), <AccountName address={origin.creator!} />)}
          {origin.createdAt ? ` · ${when(origin.createdAt)}` : null}
        </p>
      )}
      {arrival && (
        <p>
          {arrival.minted ? (
            t("Received on {date}", { date: when(arrival.at) })
          ) : (
            place(t("Received from {name} on {date}", { name: MARK, date: when(arrival.at) }), <AccountName address={arrival.from} />)
          )}
        </p>
      )}
    </div>
  );
}
