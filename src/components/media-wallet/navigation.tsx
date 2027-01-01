"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { MediaWalletView } from "./types.js";

export interface WalletNavigation {
  view: MediaWalletView;
  /** Changes whenever a screen starts, even when the same one starts again. */
  viewKey: number;
  /** A transaction is running: the wallet stays open on this screen. */
  busy: boolean;
  push: (view: MediaWalletView) => void;
  back: () => void;
  /** Home, or Home with `view` on top. */
  reset: (view?: MediaWalletView) => void;
  close: () => void;
  setBusy: (busy: boolean) => void;
}

export const WalletNavigationContext = createContext<WalletNavigation | null>(null);

export function useWalletNavigation(): WalletNavigation {
  const navigation = useContext(WalletNavigationContext);
  if (!navigation) throw new Error("useWalletNavigation must be used inside MediaWalletOverlay");
  return navigation;
}

interface Entry {
  key: number;
  view: MediaWalletView;
}

let lastKey = 0;
const entry = (view: MediaWalletView): Entry => ({ key: ++lastKey, view });

/** Home is always at the bottom, so Back is never a dead end. */
const stackFor = (view: MediaWalletView = { name: "home" }): Entry[] =>
  view.name === "home" ? [entry(view)] : [entry({ name: "home" }), entry(view)];

interface WalletState {
  open: boolean;
  busy: boolean;
  stack: Entry[];
}

/** Whether the wallet is open, and the screens behind the one on show. */
export function useWalletStack(): { open: boolean; show: (view?: MediaWalletView) => void; navigation: WalletNavigation } {
  const [{ open, busy, stack }, setState] = useState<WalletState>(() => ({ open: false, busy: false, stack: stackFor() }));

  const show = useCallback(
    (view?: MediaWalletView) => setState((s) => (s.busy ? s : { ...s, open: true, stack: stackFor(view) })),
    [],
  );

  const actions = useMemo(
    () => ({
      push: (view: MediaWalletView) =>
        setState((s) => ({ ...s, stack: view.name === "home" ? stackFor(view) : [...s.stack, entry(view)] })),
      back: () => setState((s) => (s.stack.length > 1 ? { ...s, stack: s.stack.slice(0, -1) } : s)),
      reset: (view?: MediaWalletView) => setState((s) => ({ ...s, stack: stackFor(view) })),
      close: () => setState((s) => (s.busy ? s : { ...s, open: false })),
      setBusy: (next: boolean) => setState((s) => ({ ...s, busy: next })),
    }),
    [],
  );

  const current = stack[stack.length - 1]!;
  const navigation = useMemo(() => ({ ...actions, view: current.view, viewKey: current.key, busy }), [actions, current, busy]);
  return { open, show, navigation };
}
