"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Monitor, Plus, Smartphone } from "lucide-react";
import { canRemoveDevice, describeDevices, type DeviceEntry } from "@medialane/sdk/starknet";
import { Button } from "../button.js";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../dialog.js";
import { StatusPill } from "../status-pill.js";
import { AccountSection } from "./account-section.js";
import { describeError } from "../../utils/describe-error.js";
import { DeviceApprovalDialog } from "./device-approval-dialog.js";
import type { DeviceWallet, LoadSealedOwner } from "./wallet-types.js";
import { useT } from "../../i18n/provider.js";

const short = (v: string) => `${v.slice(0, 10)}…${v.slice(-6)}`;

export interface DevicesSectionProps {
  walletAddress: string;
  wallet: DeviceWallet;
  loadSealed: LoadSealedOwner;
}

export function DevicesSection({ walletAddress, wallet, loadSealed }: DevicesSectionProps) {
  const t = useT();
  const [devices, setDevices] = useState<DeviceEntry[] | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [removing, setRemoving] = useState<DeviceEntry | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    const sealed = loadSealed();
    if (!sealed) return;
    wallet
      .getOwners(walletAddress)
      .then((owners) => setDevices(describeDevices(owners, sealed.ownerPubKey)))
      .catch(() => setDevices([]));
  }, [walletAddress, wallet, loadSealed]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const closeRemove = () => {
    if (busy) return;
    setRemoving(null);
    setError(null);
  };

  const remove = async () => {
    const sealed = loadSealed();
    if (!sealed || !removing) return;
    setBusy(true);
    setError(null);
    try {
      await wallet.removeDevice(sealed, removing.guid);
      setRemoving(null);
      refresh();
    } catch (e) {
      setError(describeError(e).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AccountSection
      icon={Smartphone}
      title={t("Approved devices")}
      description={t("Add a device to use this account elsewhere.")}
    >
      {devices === null ? (
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
      ) : devices.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("No devices found for this account.")}</p>
      ) : (
        <ul className="space-y-2">
          {devices.map((device) => (
            <li
              key={device.guid}
              className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-background px-4 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Monitor className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="truncate font-mono text-xs text-muted-foreground">{short(device.guid)}</span>
              </div>
              {device.isThisDevice ? (
                <StatusPill tone="ok">{t("This device")}</StatusPill>
              ) : (
                <Button
                  size="sm"
                  variant="soft"
                  disabled={!canRemoveDevice(devices, device.guid)}
                  onClick={() => setRemoving(device)}
                >
                  {t("Remove")}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      <Button size="sm" onClick={() => setAddOpen(true)}>
        <Plus />
        {t("Add a device")}
      </Button>

      <DeviceApprovalDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onApproved={refresh}
        wallet={wallet}
        loadSealed={loadSealed}
      />
      <Dialog open={removing !== null} onOpenChange={(open) => (open ? undefined : closeRemove())}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Remove this device from the account?")}</DialogTitle>
            <DialogDescription>{t("It will no longer be able to sign for the account.")}</DialogDescription>
          </DialogHeader>
          {removing ? (
            <p className="break-all rounded-xl bg-muted p-4 font-mono text-xs text-muted-foreground">{removing.guid}</p>
          ) : null}
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <div className="flex gap-2">
            <Button variant="soft" className="flex-1" onClick={closeRemove} disabled={busy}>
              {t("Cancel")}
            </Button>
            <Button variant="destructive" className="flex-1" onClick={remove} disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : null}
              {t("Remove device")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AccountSection>
  );
}
