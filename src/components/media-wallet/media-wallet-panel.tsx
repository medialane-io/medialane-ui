"use client";

import { Settings, X } from "lucide-react";
import Link from "../link.js";
import { CanvasDialog } from "../canvas-dialog.js";
import { MediaWallet } from "./media-wallet.js";
import { MEDIA_WALLET_PORTAL_ID } from "./action-modal.js";
import { useWalletNavigation } from "./navigation.js";
import { useT } from "../../i18n/provider.js";

const CORNER_BUTTON =
  "grid h-8 w-8 place-items-center rounded-full bg-foreground/[0.06] text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground";

export default function MediaWalletPanel({ open }: { open: boolean }) {
  const t = useT();
  const { busy, close } = useWalletNavigation();
  return (
    <CanvasDialog open={open} onClose={close} busy={busy} label={t("Media Wallet")} id={MEDIA_WALLET_PORTAL_ID}>
      {!busy && (
        <div className="absolute right-3 top-3 z-20 flex items-center gap-2">
          <Link href="/settings" onClick={close} aria-label={t("Settings")} className={CORNER_BUTTON}>
            <Settings className="h-4 w-4" />
          </Link>
          <button onClick={close} aria-label={t("Close wallet")} className={CORNER_BUTTON}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <MediaWallet />
      </div>
    </CanvasDialog>
  );
}
