"use client";

import { useRef, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Dialog, DialogOverlay, DialogPortal, DialogTitle } from "./dialog.js";
import { cn } from "../utils/cn.js";

export interface CanvasDialogProps {
  open: boolean;
  onClose: () => void;
  /** What screen readers call the window. */
  label: string;
  /** While true the window stays open: Escape and clicks outside do nothing. */
  busy?: boolean;
  id?: string;
  children: ReactNode;
}

/** A phone-shaped window over the page: at the bottom on phones, in the middle on larger screens. */
export function CanvasDialog({ open, onClose, label, busy = false, id, children }: CanvasDialogProps) {
  const content = useRef<HTMLDivElement>(null);
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next && !busy) onClose(); }}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          ref={content}
          id={id}
          data-canvas-dialog=""
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            content.current?.focus();
          }}
          className={cn(
            "fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 mx-auto flex h-fit w-[calc(100%-1.5rem)] max-w-[390px] flex-col sm:inset-y-0 sm:my-auto",
            "aspect-[9/19.5] max-h-[85dvh] overflow-hidden rounded-2xl bg-background focus:outline-none",
            "duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-bottom-6 data-[state=open]:slide-in-from-bottom-6",
          )}
        >
          <DialogTitle className="sr-only">{label}</DialogTitle>
          {children}
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
