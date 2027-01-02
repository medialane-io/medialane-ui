"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Link2, Loader2, ShieldCheck, XCircle } from "lucide-react";
import { answerAccountLink, type AccountLinkRequest, type LinkableApp, type LinkWindow } from "@medialane/sdk/starknet";
import { useT } from "../../i18n/provider.js";
import type { AppWallet } from "../../utils/app-wallet.js";
import { describeError } from "../../utils/describe-error.js";
import { useSession } from "../../utils/use-session.js";
import { useWalletSession } from "../../utils/use-wallet-session.js";
import { Button } from "../button.js";
import Link from "../link.js";
import { PageState } from "../page-state.js";
import { usePathname } from "../router.js";

export interface ApproveLinkProps {
  wallet: AppWallet;
  /** The apps that may ask. A request from anywhere else is ignored. */
  apps: readonly LinkableApp[];
}

type Answer = "approving" | "approved" | "declined";

/**
 * The page where someone lets another Medialane app use their wallet. It reads nothing from its own address:
 * the request comes only from the window that opened it, and the browser says which app that is.
 */
export function ApproveLink({ wallet, apps }: ApproveLinkProps) {
  const t = useT();
  const pathname = usePathname();
  const { session, isLoading } = useSession();
  const { address, status } = useWalletSession(wallet);
  const [opener, setOpener] = useState<LinkWindow | null | undefined>(undefined);
  const [request, setRequest] = useState<AccountLinkRequest | null>(null);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setOpener((window.opener as LinkWindow | null) ?? null), []);

  const canSign = address !== null && status === "ready";
  useEffect(() => {
    if (!canSign || !opener || request) return;
    return answerAccountLink({ host: window, opener, apps, onRequest: setRequest });
  }, [canSign, opener, apps, request]);

  if (opener === null || apps.length === 0) {
    return <PageState icon={Link2} title={t("Open this page from the app")} description={t("It connects an account to another Medialane app, and that app opens it.")} />;
  }
  if (answer === "approved" && request) {
    return <PageState icon={CheckCircle2} iconClassName="text-emerald-500" title={t("Approved")} description={t("Return to {name}.", { name: request.app.name })} />;
  }
  if (answer === "declined" && request) {
    return <PageState icon={XCircle} title={t("Not approved")} description={t("{name} cannot use this account.", { name: request.app.name })} />;
  }
  if (opener === undefined || isLoading || status === "checking") return <Waiting label={t("Checking account…")} />;
  if (!canSign) {
    return (
      <PageState icon={ShieldCheck} title={t("Sign in to approve")} description={t("Sign in to the account to use in the other app.")}>
        <Button asChild size="lg">
          <Link href={`/connect?redirect_url=${encodeURIComponent(pathname)}`}>{t("Sign in")}</Link>
        </Button>
      </PageState>
    );
  }
  if (!request) return <Waiting label={t("Waiting for the app…")} />;

  const { app, publicKey } = request;

  const approve = async () => {
    const sealed = wallet.ownerStore.load();
    if (!sealed) return;
    setError(null);
    setAnswer("approving");
    try {
      if (!(await wallet.mediaWallet.isOwnerOf(address, publicKey))) await wallet.mediaWallet.addDevice(sealed, publicKey);
      request.approve(address);
      setAnswer("approved");
    } catch (err) {
      setError(describeError(err).message);
      setAnswer(null);
    }
  };

  const decline = () => {
    request.decline();
    setAnswer("declined");
  };

  return (
    <PageState
      icon={ShieldCheck}
      title={t("Use this account in {name}?", { name: app.name })}
      description={t("{name} will have full use of this account on that browser, like an approved device. It can be removed in Settings, under Devices.", { name: app.name })}
    >
      <dl className="space-y-3 rounded-2xl bg-muted p-5 text-left text-sm">
        <Row label={t("App")} value={app.origins.map((origin) => new URL(origin).host)[0] ?? app.name} />
        {session?.email ? <Row label={t("Account")} value={session.email} /> : null}
      </dl>
      {error ? <p role="alert" className="text-sm text-destructive">{t(error)}</p> : null}
      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <Button size="lg" className="flex-1" onClick={() => void approve()} disabled={answer === "approving"}>
          {answer === "approving" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {t("Approve")}
        </Button>
        <Button size="lg" variant="soft" className="flex-1" onClick={decline} disabled={answer === "approving"}>
          {t("Don't approve")}
        </Button>
      </div>
    </PageState>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-all text-right font-medium">{value}</dd>
    </div>
  );
}

function Waiting({ label }: { label: string }) {
  return (
    <PageState>
      <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        {label}
      </p>
    </PageState>
  );
}
