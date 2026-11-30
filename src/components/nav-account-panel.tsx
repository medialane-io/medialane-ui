"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useT } from "../i18n/provider.js";

export interface NavAccountPanelProps {
  open: boolean;
  close: () => void;
  children: React.ReactNode;
}

export default function NavAccountPanel({ open, close, children }: NavAccountPanelProps) {
  const t = useT();
  return (
    <AnimatePresence>
      {open && (
        <>

          <motion.div
            className="nav-canvas-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={close}
          />

          <motion.div
            className="fixed inset-0 z-[101] flex items-end justify-center p-3 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:items-center sm:p-4"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            onClick={close}
          >
            <div
              className="relative w-full max-w-[380px] overflow-hidden rounded-2xl bg-background/90 backdrop-blur-2xl backdrop-saturate-150"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
                <span className="h-1 w-9 rounded-full bg-muted-foreground/30" />
              </div>
              <button
                onClick={close}
                className="absolute right-3 top-3 rounded-xl p-1 text-muted-foreground/70 transition-colors hover:bg-muted/50 hover:text-foreground"
                aria-label={t("Close")}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
              <div className="px-4 pb-4 pt-5 sm:pt-6">{children}</div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
