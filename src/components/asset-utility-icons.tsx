"use client";

import { ExternalLink, Flag, MessageCircle } from "lucide-react";
import { ShareButton } from "./share-button.js";
import { useT } from "../i18n/provider.js";

export interface AssetUtilityIconsProps {
  contractExplorerHref: string;
  shareTitle: string;
  onReportClick: () => void;
  commentTotal: number;
  onCommentsClick: () => void;
}

export function AssetUtilityIcons({
  contractExplorerHref,
  shareTitle,
  onReportClick,
  commentTotal,
  onCommentsClick,
}: AssetUtilityIconsProps) {
  const t = useT();
  return (
    <div className="flex items-center gap-1 text-muted-foreground">
      <button
        type="button"
        title={t("Comments")}
        onClick={onCommentsClick}
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-2xl px-2 hover:bg-muted/50 hover:text-foreground transition-colors"
      >
        <MessageCircle className="h-4 w-4" />
        {commentTotal > 0 ? <span className="text-xs tabular-nums">{commentTotal}</span> : null}
      </button>
      <a
        href={contractExplorerHref}
        target="_blank"
        rel="noopener noreferrer"
        title={t("View contract")}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-2xl hover:bg-muted/50 hover:text-foreground transition-colors"
      >
        <ExternalLink className="h-4 w-4" />
      </a>
      <ShareButton title={shareTitle} variant="ghost" size="icon" />
      <button
        type="button"
        title={t("Report this asset")}
        onClick={onReportClick}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-2xl hover:bg-muted/50 hover:text-foreground transition-colors"
      >
        <Flag className="h-4 w-4" />
      </button>
    </div>
  );
}
