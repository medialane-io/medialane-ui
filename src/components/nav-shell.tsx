"use client";

import * as React from "react";
import { User, Wallet } from "lucide-react";
import { cn } from "../utils/cn.js";
import { useT } from "../i18n/provider.js";
import { lazyPanel } from "./lazy-panel.js";

const NavAccountPanel = lazyPanel(() => import("./nav-account-panel.js"));

export interface NavBrandButtonProps {

  onClick?: () => void;
  className?: string;
  "aria-label"?: string;

  iconSrc?: string;
}

export function NavBrandButton({ onClick, className, iconSrc = "/icon.png", ...rest }: NavBrandButtonProps) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onClick ?? (() => document.dispatchEvent(new CustomEvent(ML_NAV_OPEN)))}
      aria-label={rest["aria-label"] ?? t("Open navigation")}
      className={cn(
        "group flex h-11 items-center gap-2 rounded-full",
        "bg-background/10 pl-2.5 pr-3 backdrop-blur-xl backdrop-saturate-150",
        "transition-colors hover:bg-background/20 active:scale-[0.97]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
        className
      )}
    >

      <img src={iconSrc} alt="Medialane" width={30} height={30} className="h-[30px] w-[30px] shrink-0" />
      <span className="flex flex-col gap-[5px]" aria-hidden="true">
        <span className="h-[1.5px] w-4 rounded-full bg-muted-foreground transition-all group-hover:w-4 group-hover:bg-foreground" />
        <span className="h-[1.5px] w-2.5 rounded-full bg-muted-foreground transition-all group-hover:w-4 group-hover:bg-foreground" />
      </span>
    </button>
  );
}

export interface NavIconButtonProps {
  onClick?: () => void;
  className?: string;
  "aria-label": string;

  indicator?: boolean;
  children: React.ReactNode;
}

export function NavIconButton({ onClick, className, indicator, children, ...rest }: NavIconButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={rest["aria-label"]}
      className={cn(
        "relative flex h-11 w-11 items-center justify-center rounded-full",
        "bg-background/10 text-muted-foreground backdrop-blur-xl backdrop-saturate-150",
        "transition-colors hover:bg-background/20 hover:text-foreground active:scale-[0.97]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
        className
      )}
    >
      {children}
      {indicator && (
        <span className="absolute right-[3px] top-[3px] h-2.5 w-2.5 rounded-full border-2 border-background bg-brand-blue" />
      )}
    </button>
  );
}

export interface NavWalletTriggerProps {
  onClick?: () => void;
  className?: string;
  "aria-label"?: string;

  connected?: boolean;

  iconSrc?: string;

  disconnectedIcon?: React.ReactNode;

  connectedIcon?: React.ReactNode;
}

export const NavWalletTrigger = React.forwardRef<HTMLButtonElement, NavWalletTriggerProps>(
  function NavWalletTrigger({ onClick, className, connected = false, iconSrc, disconnectedIcon, connectedIcon, ...rest }, ref) {
  const t = useT();
    return (
      <button
        ref={ref}
        type="button"
        onClick={onClick}
        aria-label={rest["aria-label"] ?? (connected ? t("Account") : t("Connect wallet"))}
        className={cn(
          "ml-nav-wallet-trigger relative flex h-11 w-11 items-center justify-center rounded-full",
          "bg-background/10 text-muted-foreground backdrop-blur-xl backdrop-saturate-150",
          "transition-colors hover:bg-background/20 hover:text-foreground active:scale-[0.97]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
          connected && "ml-nav-wallet-trigger--connected",
          className
        )}
      >
        <span className="ml-nav-wallet-ring" aria-hidden="true" />
        {connected
          ? (iconSrc
              ? <img src={iconSrc} alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-full" />
              : (connectedIcon ?? <User className="h-3.5 w-3.5" />))
          : (disconnectedIcon ?? <Wallet className="h-3.5 w-3.5" />)}
      </button>
    );
  }
);

const ML_ACCOUNT_OPEN = "ml:account-open";
const ML_ACCOUNT_CLOSE = "ml:account-close";
const ML_NAV_OPEN = "ml:nav-open";
const ML_NAV_CLOSE = "ml:nav-close";

export function useNavAccountSheet() {
  return {
    open: () => document.dispatchEvent(new CustomEvent(ML_ACCOUNT_OPEN)),
    close: () => document.dispatchEvent(new CustomEvent(ML_ACCOUNT_CLOSE)),
  };
}

export interface NavAccountSheetProps {

  children: React.ReactNode;
}

export function NavAccountSheet({ children }: NavAccountSheetProps) {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const onOpen = () => {
      document.dispatchEvent(new CustomEvent(ML_NAV_CLOSE));
      setOpen(true);
    };
    const onClose = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener(ML_ACCOUNT_OPEN, onOpen);
    document.addEventListener(ML_ACCOUNT_CLOSE, onClose);
    document.addEventListener(ML_NAV_OPEN, onClose);
    document.addEventListener(ML_NAV_CLOSE, onClose);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener(ML_ACCOUNT_OPEN, onOpen);
      document.removeEventListener(ML_ACCOUNT_CLOSE, onClose);
      document.removeEventListener(ML_NAV_OPEN, onClose);
      document.removeEventListener(ML_NAV_CLOSE, onClose);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <NavAccountPanel open={open} close={() => setOpen(false)}>
      {children}
    </NavAccountPanel>
  );
}
