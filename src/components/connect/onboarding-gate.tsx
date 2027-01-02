"use client";

import { useEffect, useRef } from "react";
import type { AppWallet } from "../../utils/app-wallet.js";
import { useWalletSession } from "../../utils/use-wallet-session.js";
import { usePathname, useRouter } from "../router.js";

const SETS_UP_ITSELF = ["/connect", "/onboarding"];

export interface OnboardingGateProps {
  wallet: AppWallet;
  /** More pages that set a wallet up themselves, besides `/connect` and `/onboarding`. */
  except?: readonly string[];
}

/** Sends someone whose wallet needs setup on this browser to `/onboarding`, and back afterwards. */
export function OnboardingGate({ wallet, except = [] }: OnboardingGateProps) {
  const { status } = useWalletSession(wallet);
  const router = useRouter();
  const pathname = usePathname();
  const lastRedirect = useRef<string | null>(null);

  const leaveAlone = [...SETS_UP_ITSELF, ...except].some((page) => pathname === page || pathname.startsWith(`${page}/`));
  const needed = status === "needs-setup" && !leaveAlone;

  useEffect(() => {
    if (!needed || lastRedirect.current === pathname || wallet.mediaWallet.isDeploying()) return;
    lastRedirect.current = pathname;
    router.push(`/onboarding?redirect_url=${encodeURIComponent(pathname)}`);
  }, [needed, pathname, router, wallet]);

  return null;
}
