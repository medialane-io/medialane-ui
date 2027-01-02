"use client";

import { Suspense, useEffect } from "react";
import { useT } from "../../i18n/provider.js";
import type { AppWallet } from "../../utils/app-wallet.js";
import type { LinkSource } from "../../utils/use-account-link.js";
import { safeRelativePath } from "../../utils/safe-redirect.js";
import { useSession } from "../../utils/use-session.js";
import { useWalletSession } from "../../utils/use-wallet-session.js";
import { useRouter, useSearchParams } from "../router.js";
import { AccountCard } from "./account-card.js";

export interface FinishAccountProps {
  wallet: AppWallet;
  linkFrom?: LinkSource;
  /** Where to go when the address has no `redirect_url`. */
  home: string;
}

/**
 * The page that finishes the wallet of someone signed in. Anyone signed out, or whose wallet is not
 * on this browser, goes to `/connect` first.
 */
export function FinishAccount(props: FinishAccountProps) {
  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <Suspense fallback={null}>
        <Finish {...props} />
      </Suspense>
    </div>
  );
}

function Finish({ wallet, linkFrom, home }: FinishAccountProps) {
  const t = useT();
  const router = useRouter();
  const redirectTo = safeRelativePath(useSearchParams().get("redirect_url")) ?? home;
  const { session, isLoading } = useSession();
  const { hasWallet } = useWalletSession(wallet);

  const needsSignIn = !isLoading && (!session || (!!session.walletAddress && !hasWallet));

  useEffect(() => {
    if (needsSignIn) router.replace(`/connect?redirect_url=${encodeURIComponent(redirectTo)}`);
  }, [needsSignIn, router, redirectTo]);

  if (needsSignIn || !session) return null;

  return (
    <AccountCard
      wallet={wallet}
      start="wallet"
      linkFrom={linkFrom}
      title={t("Secure the account")}
      description={t("Finish account setup.")}
      redirectTo={redirectTo}
    />
  );
}
