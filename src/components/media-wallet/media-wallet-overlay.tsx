"use client";

import * as React from "react";
import { lazyPanel } from "../lazy-panel.js";
import { useWalletStack, WalletNavigationContext } from "./navigation.js";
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
  const { open, show, navigation } = useWalletStack();
  const { close } = navigation;

  React.useEffect(() => {
    // An event opened without a view carries null, not undefined.
    const onOpen = (e: Event) => show((e as CustomEvent<MediaWalletView | null>).detail ?? undefined);
    document.addEventListener(WL_OPEN, onOpen);
    document.addEventListener(WL_CLOSE, close);
    return () => {
      document.removeEventListener(WL_OPEN, onOpen);
      document.removeEventListener(WL_CLOSE, close);
    };
  }, [show, close]);

  return (
    <MediaWalletAppContext.Provider value={app}>
      <WalletNavigationContext.Provider value={navigation}>
        <MediaWalletPanel open={open} />
      </WalletNavigationContext.Provider>
    </MediaWalletAppContext.Provider>
  );
}
