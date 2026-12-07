"use client";

import { useState } from "react";
import { ExternalLink, Flag, Layers, MoreHorizontal } from "lucide-react";
import { assetHref, collectionHref, type ApiOrder } from "@medialane/sdk";
import Link from "./link.js";
import { ActionButton } from "./action-button.js";
import { CARD_ICON_BUTTON } from "./card-button-classes.js";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "./dropdown-menu.js";
import { ReportDialog } from "./report-dialog.js";
import { useT } from "../i18n/provider.js";

export function ListingCardMenu({ order }: { order: ApiOrder }) {
  const t = useT();
  const [reportOpen, setReportOpen] = useState(false);
  const contract = order.nftContract ?? "";
  const tokenId = order.nftTokenId ?? "";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <ActionButton small className={CARD_ICON_BUTTON} onClick={(e) => e.preventDefault()} aria-label={t("More actions")}>
            <MoreHorizontal className="h-4 w-4" />
          </ActionButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem asChild>
            <Link href={assetHref("STARKNET", contract, tokenId)} className="flex items-center gap-2">
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
              {t("View asset")}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={collectionHref("STARKNET", contract)} className="flex items-center gap-2">
              <Layers className="h-3.5 w-3.5 text-muted-foreground" />
              {t("View collection")}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="flex items-center gap-2 text-destructive focus:text-destructive" onClick={(e) => { e.preventDefault(); setReportOpen(true); }}>
            <Flag className="h-3.5 w-3.5" />
            {t("Report")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {reportOpen ? (
        <ReportDialog open={reportOpen} onOpenChange={setReportOpen} target={{ type: "TOKEN", contract, tokenId, name: order.token?.name ?? undefined }} />
      ) : null}
    </>
  );
}
