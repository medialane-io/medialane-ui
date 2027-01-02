"use client";

import { X } from "lucide-react";
import { AddressQr } from "../media-wallet/address-qr.js";
import { CanvasDialog } from "../canvas-dialog.js";
import { NavIconButton } from "../nav-shell.js";
import { useT } from "../../i18n/provider.js";

/** The code a person shows at an event. It holds their address and nothing else. */
export function PassportCodeDialog({ address, open, onClose }: { address: string; open: boolean; onClose: () => void }) {
  const t = useT();
  return (
    <CanvasDialog open={open} onClose={onClose} label={t("My code")}>
      <div className="flex justify-end p-4">
        <NavIconButton aria-label={t("Close")} onClick={onClose}><X className="h-5 w-5" /></NavIconButton>
      </div>
      <div className="m-auto space-y-5 px-6 pb-20 text-center">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold">{t("My code")}</h2>
          <p className="text-sm text-muted-foreground">{t("Show it at the event to get your stamp.")}</p>
        </div>
        <AddressQr value={address} size={236} />
        <p className="text-sm">{t("It works for all your passports.")}</p>
      </div>
    </CanvasDialog>
  );
}
