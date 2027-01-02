"use client";

import { useState, type ReactNode } from "react";
import { AtSign, CheckCircle2, Clock, Loader2, XCircle, type LucideIcon } from "lucide-react";
import { profileHref } from "@medialane/sdk";
import { Button } from "../button.js";
import { Input } from "../input.js";
import Link from "../link.js";
import { ShareButton } from "../share-button.js";
import { Skeleton } from "../skeleton.js";
import { StatusPill } from "../status-pill.js";
import { useMedialaneApp } from "../medialane-app.js";
import { cn } from "../../utils/cn.js";
import { describeError } from "../../utils/describe-error.js";
import { useMyUsernameClaim } from "../../utils/use-my-username-claim.js";
import { useMedialaneClient } from "../../utils/use-medialane-client.js";
import { useT } from "../../i18n/provider.js";

const SITE = "medialane.io/creator/";
const MIN_LENGTH = 3;
const MAX_LENGTH = 20;

const TONES = {
  good: { box: "border-green-500/40 bg-green-500/5", icon: "text-green-600 dark:text-green-500" },
  warn: { box: "border-yellow-500/30 bg-yellow-500/5", icon: "text-yellow-600 dark:text-yellow-400" },
  bad: { box: "border-destructive/30 bg-destructive/5", icon: "text-destructive" },
};

function Status({ tone, icon: Icon, title, pill, children }: { tone: keyof typeof TONES; icon: LucideIcon; title: string; pill?: ReactNode; children: ReactNode }) {
  return (
    <div className={cn("flex items-start gap-3 rounded-xl border p-4", TONES[tone].box)}>
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", TONES[tone].icon)} />
      <div className="min-w-0 flex-1 space-y-1 text-sm text-muted-foreground">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium text-foreground">{title}</p>
          {pill}
        </div>
        {children}
      </div>
    </div>
  );
}

type Check = { state: "idle" | "checking" | "available" } | { state: "taken"; reason?: string };

function UsernameForm({ onClaimed }: { onClaimed: () => Promise<unknown> }) {
  const t = useT();
  const client = useMedialaneClient();
  const { walletAddress, ensureSignedIn } = useMedialaneApp();
  const [username, setUsername] = useState("");
  const [check, setCheck] = useState<Check>({ state: "idle" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const available = check.state === "available";
  const busy = submitting || check.state === "checking";
  const ready = !!walletAddress && !busy && username.length >= MIN_LENGTH;

  const change = (value: string) => {
    setUsername(value.toLowerCase().replace(/[^a-z0-9_-]/g, ""));
    setCheck({ state: "idle" });
    setError(null);
  };

  const checkAvailability = async () => {
    setCheck({ state: "checking" });
    setError(null);
    try {
      const result = await client.api.creators.usernameAvailability(username);
      setCheck(result.available ? { state: "available" } : { state: "taken", reason: result.reason });
    } catch (err) {
      setCheck({ state: "idle" });
      setError(describeError(err).message);
    }
  };

  const claim = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await ensureSignedIn?.();
      await client.api.creators.submitUsernameClaim(username);
      await onClaimed();
    } catch (err) {
      setError(describeError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      className="space-y-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) void (available ? claim() : checkAvailability());
      }}
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <AtSign className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
          <Input
            className="pl-11 tabular-nums"
            aria-label={t("Username")}
            placeholder={t("name")}
            value={username}
            onChange={(e) => change(e.target.value)}
            maxLength={MAX_LENGTH}
            disabled={busy}
          />
        </div>
        <Button type="submit" variant={available ? "default" : "soft"} disabled={!ready} className="h-[var(--field-h,3rem)] shrink-0 px-6">
          {busy && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
          {submitting ? t("Submitting…") : check.state === "checking" ? t("Checking…") : available ? t("Claim @{username}", { username }) : t("Check")}
        </Button>
      </div>
      {available && <p role="status" className="text-sm font-medium text-green-600 dark:text-green-500">{t("@{username} is available", { username })}</p>}
      {check.state === "taken" && <p role="alert" className="text-sm text-destructive">{check.reason ?? t("That username is not available.")}</p>}
      {error && <p role="alert" className="text-sm text-destructive">{t(error)}</p>}
    </form>
  );
}

export interface UsernameClaimSectionProps {
  /** Shown instead of the form while signed out, in apps where signing in is a separate step. */
  signIn?: ReactNode;
}

export function UsernameClaimSection({ signIn }: UsernameClaimSectionProps) {
  const t = useT();
  const { signedIn } = useMedialaneApp();
  const { username, claim, isLoading, mutate } = useMyUsernameClaim();

  if (isLoading) return <Skeleton className="h-10 w-full" />;

  if (username) {
    return (
      <Status tone="good" icon={CheckCircle2} title={t("Username active")}>
        <p className="break-words">
          {t("The profile is live at")}{" "}
          <Link href={profileHref({ username })} className="font-medium tabular-nums text-primary hover:underline">{SITE}{username}</Link>
        </p>
        <ShareButton title={`@${username}`} url={`https://www.${SITE}${username}`} className="mt-2" />
      </Status>
    );
  }

  if (!signedIn && signIn) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">{t("Sign in to see or claim a username.")}</p>
        {signIn}
      </div>
    );
  }

  if (claim?.status === "PENDING") {
    return (
      <Status tone="warn" icon={Clock} title={t("Claim under review")} pill={<StatusPill tone="warn">{t("Pending")}</StatusPill>}>
        <p>{t.rich("{username} is in DAO review.", { username: <span className="font-medium tabular-nums text-foreground">@{claim.username}</span> })}</p>
      </Status>
    );
  }

  return (
    <div className="space-y-4">
      {claim?.status === "REJECTED" ? (
        <Status tone="bad" icon={XCircle} title={t("Claim rejected")}>
          <p>{t.rich("{username} was not approved.", { username: <span className="tabular-nums text-foreground">@{claim.username}</span> })}</p>
          {claim.adminNotes && <p className="italic">“{claim.adminNotes}”</p>}
          <p>{t("A new claim can be submitted below.")}</p>
        </Status>
      ) : (
        <p className="text-sm text-muted-foreground">
          {t.rich("A shareable URL like {url} after DAO review.", { url: <span className="tabular-nums text-foreground">{SITE}{t("name")}</span> })}
        </p>
      )}
      <UsernameForm onClaimed={() => mutate()} />
    </div>
  );
}
