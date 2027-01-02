"use client";

import { AlertCircle, ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../dialog.js";
import { Alert, AlertDescription } from "../alert.js";
import { MarketplaceSignInGate } from "../marketplace-dialog-primitives.js";
import { useMedialaneApp } from "../medialane-app.js";

interface MarketplaceDialogProps {
  open: boolean;
  /** A transaction is running, so there is no close button. */
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  children: React.ReactNode;
}

export function MarketplaceDialog({ open, busy, onOpenChange, title, description, children }: MarketplaceDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent hideClose={busy} className="flex flex-col gap-0 overflow-x-hidden rounded-3xl p-0 sm:max-w-[500px] [&>*]:shrink-0">
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <DialogDescription className="sr-only">{description}</DialogDescription>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function DialogErrorAlert({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <Alert variant="destructive">
      <AlertCircle className="h-4 w-4" />
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  );
}

export function DialogNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-center gap-1.5">
      <ShieldCheck className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
      <p className="text-sm text-center text-muted-foreground">{children}</p>
    </div>
  );
}

export function DialogSignInGate({ title, description }: { title: string; description: string }) {
  const { onRequireWallet } = useMedialaneApp();
  return <MarketplaceSignInGate title={title} description={description} onClick={onRequireWallet} />;
}
