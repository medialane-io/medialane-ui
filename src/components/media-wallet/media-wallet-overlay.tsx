"use client";

import * as React from "react";
import { lazyPanel } from "../lazy-panel.js";
import { MediaWalletAppContext, type MediaWalletAppProps, type MediaWalletView } from "./types.js";

const MediaWalletPanel = lazyPanel(() => import("./media-wallet-panel.js"));

const WL_OPEN = "ml:media-wallet-open";
const WL_CLOSE = "ml:media-wallet-close";

export function useMediaWallet() {
  return {
    open: (view?: MediaWalletView) =>
      document.dispatchEvent(new CustomEvent<MediaWalletView | undefined>(WL_OPEN, { detail: view })),
    close: () => document.dispatchEvent(new CustomEvent(WL_CLOSE)),
  };
}

export function MediaWalletOverlay(app: MediaWalletAppProps) {
  const [open, setOpen] = React.useState(false);
  const [initialView, setInitialView] = React.useState<MediaWalletView | undefined>(undefined);

  React.useEffect(() => {
    const onOpen = (e: Event) => {
      setInitialView((e as CustomEvent<MediaWalletView | undefined>).detail);
      setOpen(true);
    };
    const onClose = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener(WL_OPEN, onOpen);
    document.addEventListener(WL_CLOSE, onClose);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener(WL_OPEN, onOpen);
      document.removeEventListener(WL_CLOSE, onClose);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const close = () => setOpen(false);

  return (
    <MediaWalletAppContext.Provider value={app}>
      <MediaWalletPanel open={open} close={close} initialView={initialView} />
    </MediaWalletAppContext.Provider>
  );
}
