"use client";

import * as React from "react";
import { lazyPanel } from "./lazy-panel.js";

const NavCommandDialog = lazyPanel(() => import("./nav-command-dialog.js"));

export interface NavCommand {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  iconSrc?: string;
  href?: string;
  action?: () => void;

  keywords?: string[];
}

export type NavGroupTone = "blue" | "muted" | "orange" | "maeve";

export interface NavCommandGroup {

  heading?: string;
  /** Icon tile color for the section. Blue tiles with white icons by default. */
  tone?: NavGroupTone;
  items: NavCommand[];
}

export interface NavCommandMenuProps {
  commands: NavCommandGroup[];

  trigger?: React.ReactNode;

  accountSlot?: React.ReactNode;

  footerSlot?: React.ReactNode;

  showKeyboardHints?: boolean;

  brandSlot?: React.ReactNode;

  search?: boolean;
}

const ML_NAV_OPEN  = "ml:nav-open";
const ML_NAV_CLOSE = "ml:nav-close";

/** An open dialog keeps the keyboard to itself, so the menu could not be used over it. */
const dialogOpen = () => document.querySelector('[role="dialog"][data-state="open"]') !== null;

export function useNavCommandMenu() {
  return {
    open:  () => document.dispatchEvent(new CustomEvent(ML_NAV_OPEN)),
    close: () => document.dispatchEvent(new CustomEvent(ML_NAV_CLOSE)),
  };
}

export function NavCommandMenu({ trigger, ...props }: NavCommandMenuProps) {
  const [open, setOpen] = React.useState(false);
  const close = React.useCallback(() => setOpen(false), []);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev && !dialogOpen());
      }
      if (e.key === "Escape") setOpen(false);
    };
    const onOpen  = () => setOpen(true);
    const onClose = () => setOpen(false);

    document.addEventListener("keydown", onKey);
    document.addEventListener(ML_NAV_OPEN, onOpen);
    document.addEventListener(ML_NAV_CLOSE, onClose);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener(ML_NAV_OPEN, onOpen);
      document.removeEventListener(ML_NAV_CLOSE, onClose);
    };
  }, []);

  return (
    <>
      {trigger}
      <NavCommandDialog {...props} open={open} close={close} />
    </>
  );
}
