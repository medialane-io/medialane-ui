"use client";

import { ArrowRight, EyeOff } from "lucide-react";
import { formatAmount } from "@medialane/sdk";
import { ActionButton } from "./action-button.js";
import { BackButton } from "./back-button.js";
import Link from "./link.js";
import { useMedialaneApp } from "./medialane-app.js";
import { PageContainer } from "./page-container.js";
import { PageHeader } from "./page-header.js";
import { panelTint } from "./panel.js";
import { SectionHeading } from "./section-heading.js";
import { Skeleton } from "./skeleton.js";
import { USDC_DECIMALS } from "./launchpad/subscription-create-schema.js";
import { useT } from "../i18n/provider.js";
import { describeError } from "../utils/describe-error.js";
import { useRequest } from "../utils/use-request.js";
import { subscriptionHref, useMySubscriptions } from "../utils/use-subscriptions.js";

function MySubscriptions() {
  const t = useT();
  const app = useMedialaneApp();
  const { subscriptions, isLoading, error } = useMySubscriptions();
  const signIn = useRequest();

  if (!app.walletAddress || !app.signedIn) {
    const open = () => (app.walletAddress ? void signIn.run(async () => app.ensureSignedIn?.()) : app.onRequireWallet());
    return (
      <div className="space-y-2">
        <ActionButton small disabled={signIn.busy} onClick={open}>{t("Sign in to see yours")}</ActionButton>
        {signIn.error && <p role="alert" className="text-sm text-destructive">{t(signIn.error)}</p>}
      </div>
    );
  }
  if (isLoading) return <Skeleton className="h-20 w-full rounded-2xl" />;
  if (error) return <p role="alert" className="text-sm text-destructive">{t(describeError(error).message)}</p>;
  if (subscriptions.length === 0) return <p className="text-sm text-muted-foreground">{t("You have no subscriptions yet.")}</p>;

  return (
    <ul className="space-y-2">
      {subscriptions.map((s) => (
        <li key={s.id}>
          <Link href={subscriptionHref(s.id)} className="panel flex items-center justify-between gap-3 p-4">
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{s.title}</span>
              <span className="block text-xs text-muted-foreground">
                {t("{price} USDC for {days} days", { price: formatAmount(s.price, USDC_DECIMALS), days: s.periodDays })}
                {s.active ? null : ` · ${t("Closed")}`}
              </span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function SubscriptionsPage() {
  const t = useT();
  return (
    <PageContainer variant="narrow" className="space-y-8">
      <PageHeader
        back={<BackButton />}
        icon={<EyeOff />}
        title={t("Private Subscriptions")}
        subtitle={t("The public can't see what you earn from your subscription.")}
      />
      <div className="panel p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between" style={panelTint("purple")}>
        <div className="space-y-0.5">
          <p className="text-sm font-semibold">{t("Create a private subscription")}</p>
          <p className="text-xs text-muted-foreground">{t("Subscribers pay you directly. Medialane never holds the money.")}</p>
        </div>
        <ActionButton solid small asChild className="shrink-0">
          <Link href="/launchpad/subscriptions/create">{t("Get started")} <ArrowRight className="h-3.5 w-3.5" /></Link>
        </ActionButton>
      </div>
      <section className="space-y-4">
        <SectionHeading title={t("My subscriptions")} />
        <MySubscriptions />
      </section>
    </PageContainer>
  );
}
