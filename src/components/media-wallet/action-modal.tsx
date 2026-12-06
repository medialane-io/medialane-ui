"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft } from "lucide-react";
import { useT } from "../../i18n/provider.js";

export const MEDIA_WALLET_PORTAL_ID = "media-wallet-canvas";

export function CanvasPortal({ children }: { children: React.ReactNode }) {
  // Found on the first render when it's already there, so moving between panels doesn't flicker.
  const [el, setEl] = useState<HTMLElement | null>(() =>
    typeof document === "undefined" ? null : document.getElementById(MEDIA_WALLET_PORTAL_ID),
  );
  useEffect(() => {
    setEl(document.getElementById(MEDIA_WALLET_PORTAL_ID));
  }, []);
  return el ? createPortal(children, el) : null;
}

export function ActionBackdrop({ onClose }: { onClose?: () => void }) {
  return <div className="absolute inset-0 bg-transparent backdrop-blur-xl" onClick={onClose} />;
}

export function ActionModal({
  title,
  onBack,
  onClose,
  children,
}: {
  title?: string;
  /** Shows a back arrow beside the title. */
  onBack?: () => void;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const t = useT();
  return (
    <CanvasPortal>
      <div className="absolute inset-0 z-50 flex items-center justify-center p-5">
        <ActionBackdrop onClose={onClose} />
        <div className="relative z-10 w-full max-w-[360px] rounded-2xl bg-card p-5">
          <div className={`mb-4 flex items-center gap-1 ${title ? "justify-between" : "justify-end"}`}>
            {onBack && (
              <button
                onClick={onBack}
                aria-label={t("Back")}
                className="-ml-2 grid h-8 w-8 shrink-0 place-items-center rounded-full transition-colors hover:bg-foreground/5"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            {title && (
              <h2 className="min-w-0 flex-1 text-balance font-[family-name:var(--font-display)] text-lg font-bold leading-tight tracking-tight">{title}</h2>
            )}
            <button
              onClick={onClose}
              aria-label={t("Close")}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/5"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
          {children}
        </div>
      </div>
    </CanvasPortal>
  );
}

export function BusyOverlay({ label }: { label: string }) {
  return (
    <CanvasPortal>
      <div className="absolute inset-0 z-[60] grid place-items-center">
        <ActionBackdrop />
        <div className="panel bg-background/70 backdrop-blur-xl relative z-10 flex items-center gap-3 px-5 py-4 text-sm">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/25 border-t-white" />
          {label}
        </div>
      </div>
    </CanvasPortal>
  );
}
