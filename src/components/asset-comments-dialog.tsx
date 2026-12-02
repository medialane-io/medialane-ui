"use client";

import { MessageCircle } from "lucide-react";
import { CommentsSection } from "./comments-section.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";
import { useT } from "../i18n/provider.js";

export interface AssetCommentsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contract: string;
  tokenId: string;
  commentTotal: number;
}

export function AssetCommentsDialog({ open, onOpenChange, contract, tokenId, commentTotal }: AssetCommentsDialogProps) {
  const t = useT();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full max-w-md p-0 overflow-hidden gap-0 flex flex-col max-h-[85svh]">
        <div className="flex items-center pr-10 pl-5 py-4 shrink-0 border-b border-border/60">
          <DialogTitle className="text-base font-normal flex items-center gap-2">
            <MessageCircle className="h-4 w-4" />
            {t("Comments")}
            {commentTotal > 0 ? <span className="text-xs text-muted-foreground tabular-nums">{commentTotal}</span> : null}
          </DialogTitle>
        </div>
        <div className="flex-1 overflow-hidden">
          <CommentsSection contract={contract} tokenId={tokenId} className="h-full rounded-none border-0" />
        </div>
      </DialogContent>
    </Dialog>
  );
}
