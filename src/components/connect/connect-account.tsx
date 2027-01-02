"use client";

import { Suspense, useState } from "react";
import { useT } from "../../i18n/provider.js";
import { safeRelativePath } from "../../utils/safe-redirect.js";
import { useSearchParams } from "../router.js";
import { AccountCard } from "./account-card.js";
import type { SignInFlowProps } from "./sign-in-flow.js";
import { ValuePropCarousel, type ValueProp } from "./value-prop-carousel.js";

export interface ConnectAccountProps extends Pick<SignInFlowProps, "wallet" | "newAccounts" | "linkFrom"> {
  /** Where to go when the address has no `redirect_url`. */
  home: string;
  valueProps: ValueProp[];
}

/** The `/connect` page. */
export function ConnectAccount(props: ConnectAccountProps) {
  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 pb-12 pt-[var(--ml-page-top,5rem)]">
      <div className="w-full max-w-sm space-y-8">
        <Suspense fallback={null}>
          <Connect {...props} />
        </Suspense>
      </div>
    </div>
  );
}

function Connect({ wallet, newAccounts, linkFrom, home, valueProps }: ConnectAccountProps) {
  const t = useT();
  const redirectTo = safeRelativePath(useSearchParams().get("redirect_url")) ?? home;
  const [restoring, setRestoring] = useState(false);

  return (
    <>
      <AccountCard
        wallet={wallet}
        newAccounts={newAccounts}
        linkFrom={linkFrom}
        title={t("Connect with email")}
        redirectTo={redirectTo}
        onRestoring={setRestoring}
      />
      {restoring ? null : <ValuePropCarousel items={valueProps} />}
    </>
  );
}
