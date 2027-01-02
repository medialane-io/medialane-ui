"use client";

import { useRef, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { parsePassportCode, popHasClaimed } from "@medialane/sdk/starknet";
import { ActionButton } from "../action-button.js";
import { Button } from "../button.js";
import { Dialog, DialogContent, DialogTitle } from "../dialog.js";
import { Input } from "../input.js";
import { useMedialaneApp } from "../medialane-app.js";
import { QrScanner } from "./qr-scanner.js";
import { shortenAddress } from "../../utils/address.js";
import { describeError } from "../../utils/describe-error.js";
import { runIntentCalls } from "../../utils/run-intent-calls.js";
import { isBusyPhase, useTransaction } from "../../utils/use-transaction.js";
import { useT } from "../../i18n/provider.js";

interface Found {
  address: string;
  state: "checking" | "ready" | "has" | "failed";
  /** Why it could not be checked. */
  reason?: string;
}

/** At the door: read a person's code, give them the event's certificate, and go on to the next. */
export function PopDoor({ collection, name, onClose }: { collection: string; name: string; onClose: () => void }) {
  const t = useT();
  const app = useMedialaneApp();
  const tx = useTransaction();
  const [found, setFound] = useState<Found | null>(null);
  const [typed, setTyped] = useState("");
  const [unknown, setUnknown] = useState(false);
  const [given, setGiven] = useState(0);
  const reading = useRef(false);
  const busy = isBusyPhase(tx.phase);

  const read = async (text: string) => {
    if (reading.current) return;
    const address = parsePassportCode(text);
    setUnknown(!address);
    if (!address) return;
    reading.current = true;
    setFound({ address, state: "checking" });
    try {
      setFound({ address, state: (await popHasClaimed(app.getClient().provider, collection, address)) ? "has" : "ready" });
    } catch (err) {
      setFound({ address, state: "failed", reason: describeError(err).message });
    }
  };

  const next = () => {
    reading.current = false;
    setFound(null);
    setTyped("");
    tx.reset();
  };

  const give = async (recipient: string) => {
    const done = await tx.run(async (signer) => {
      await runIntentCalls(signer, () => app.getClient().createIntent("pop-manage", { owner: signer.address, collection, action: "issue", recipient }));
    });
    if (done) setGiven((count) => count + 1);
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <DialogContent hideClose={busy} aria-describedby={undefined} className="gap-0 overflow-hidden p-0 sm:max-w-md">
        <div className="p-5 pr-12">
          <DialogTitle className="truncate text-xl font-bold">{name}</DialogTitle>
          <p className="text-sm text-muted-foreground">{t("Point at the code on their phone")}</p>
        </div>
        <div className="flex aspect-square max-h-[45svh] w-full items-center justify-center overflow-hidden bg-brand-navy text-white">
          <QrScanner paused={!!found} onRead={(text) => void read(text)} />
        </div>

        <div className="space-y-4 p-5">
          {!found ? (
            <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); void read(typed); }}>
              <Input aria-label={t("Address")} placeholder="0x…" value={typed} onChange={(event) => setTyped(event.target.value)} />
              <Button type="submit" variant="soft" disabled={!typed.trim()}>{t("Check")}</Button>
            </form>
          ) : (
            <div className="space-y-3">
              <p className="font-mono text-sm">{shortenAddress(found.address, 6)}</p>
              {tx.phase === "success" ? (
                <>
                  <p role="status" className="flex items-center gap-2 font-semibold"><Check className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden />{t("Certificate given")}</p>
                  <ActionButton solid className="w-full" onClick={next}>{t("Next person")}</ActionButton>
                </>
              ) : found.state === "checking" ? (
                <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />{t("Checking…")}</p>
              ) : found.state === "ready" ? (
                <>
                  {tx.phase === "error" && <p role="alert" className="text-sm text-destructive">{tx.error}</p>}
                  {tx.maybeSent ? null : (
                    <ActionButton solid big className="w-full" disabled={busy} icon={busy ? <Loader2 className="h-4 w-4 animate-spin" /> : undefined} onClick={() => void give(found.address)}>
                      {busy ? t("Giving the certificate…") : t("Give the certificate")}
                    </ActionButton>
                  )}
                  {!busy && <Button variant="ghost" className="w-full" onClick={next}>{t("Scan another code")}</Button>}
                </>
              ) : (
                <>
                  <p role="status" className="text-sm">{found.state === "has" ? t("This person already received this certificate.") : found.reason}</p>
                  <ActionButton solid className="w-full" onClick={next}>{t("Scan another code")}</ActionButton>
                </>
              )}
            </div>
          )}
          {unknown && !found && <p role="alert" className="text-sm text-destructive">{t("This is not a passport code.")}</p>}
          <div className="flex items-center justify-between border-t border-border pt-4 text-sm">
            <span className="text-muted-foreground">{t("Certificates given now")}</span>
            <span className="text-lg font-bold tabular-nums">{given}</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
