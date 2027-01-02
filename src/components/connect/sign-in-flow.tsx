"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { z } from "zod";
import { MedialaneApiError } from "@medialane/sdk";
import { claimSessionWallet, type DeploymentStep } from "@medialane/sdk/starknet";
import { useT } from "../../i18n/provider.js";
import { msg } from "../../i18n/translate.js";
import type { AppWallet } from "../../utils/app-wallet.js";
import { describeError } from "../../utils/describe-error.js";
import { fireConfetti } from "../../utils/media-wallet/confetti.js";
import { detectPasskeySupport } from "../../utils/passkey-support.js";
import type { LinkSource } from "../../utils/use-account-link.js";
import { useEmailCode } from "../../utils/use-email-code.js";
import { refreshSession, useSession } from "../../utils/use-session.js";
import { useWalletSession } from "../../utils/use-wallet-session.js";
import { describeWalletFailure, isPasskeyCancelled, type WalletFailureNotice } from "../../utils/wallet-failure.js";
import { checkWalletStep, refreshWalletStep } from "../../utils/wallet-step.js";
import { EmailCodeEntry } from "../account/email-code-entry.js";
import { Alert, AlertDescription } from "../alert.js";
import { Button } from "../button.js";
import { Input } from "../input.js";
import { NewBrowserWallet } from "../wallet/new-browser-wallet.js";
import { LinkAccount } from "./link-account.js";

/** How the wallet is set up: a new one, or this browser's own key on one made for the account earlier. */
type WalletSetup = { type: "wallet-setup"; replace?: boolean } | { type: "key-setup"; walletAddress: string };

type Step =
  | { name: "email"; busy?: boolean; error?: string }
  | { name: "code" }
  | { name: "choose"; linking?: boolean }
  | { name: "wallet"; progress: "checking" }
  | { name: "wallet"; progress: DeploymentStep; setup: WalletSetup; failure?: WalletFailureNotice }
  | { name: "restore" }
  | { name: "done" };

export type SignInStep = Step["name"];

const PROGRESS: Record<DeploymentStep | "checking", string> = {
  checking: msg("Checking account…"),
  "creating-passkey": msg("Creating passkey…"),
  deploying: msg("Setting up account…"),
};

const isEmailAddress = (value: string) => z.email().safeParse(value).success;

export interface SignInFlowProps {
  wallet: AppWallet;
  /** Whether an address without an account gets one right away, or confirms the email with a code first. */
  newAccounts?: "register" | "confirm-email";
  /** "wallet" finishes the wallet of someone already signed in, without asking for an email. */
  start?: "email" | "wallet";
  /** Another Medialane app whose wallet can be used here. An account without a wallet is asked which it wants. */
  linkFrom?: LinkSource;
  onStepChange?: (step: SignInStep) => void;
  onDone?: (result: { celebrated: boolean }) => void;
}

/** Signs someone in by email and gets their Media Wallet working on this browser. */
export function SignInFlow({ wallet, newAccounts = "confirm-email", start = "email", linkFrom, onStepChange, onDone }: SignInFlowProps) {
  const t = useT();
  const { mediaWallet, ownerStore, passkeyOwner } = wallet;
  const [api] = useState(() => () => wallet.getClient().api.account);
  const [step, setStep] = useState<Step>(start === "wallet" ? { name: "wallet", progress: "checking" } : { name: "email" });
  const [email, setEmail] = useState("");
  const emailCode = useEmailCode(email, api);
  const { session, isLoading } = useSession();
  const { hasWallet, isDeployed, status } = useWalletSession(wallet);
  const checkedSession = useRef(false);

  useEffect(() => {
    onStepChange?.(step.name);
  }, [step.name, onStepChange]);

  const finish = (celebrated = false) => {
    if (celebrated) void fireConfetti();
    void refreshWalletStep();
    setStep({ name: "done" });
    onDone?.({ celebrated });
  };

  const setUp = async (setup: WalletSetup) => {
    const progress = (next: DeploymentStep) => setStep({ name: "wallet", progress: next, setup });
    progress("creating-passkey");
    try {
      if (setup.type === "key-setup") {
        await claimSessionWallet(wallet.getClient().api, setup.walletAddress, {
          createOwnerKey: () => passkeyOwner.createOwnerKey(),
          loadOwner: ownerStore.load,
          saveOwner: ownerStore.save,
          removeOwner: (sealed, guid) => mediaWallet.removeDevice(sealed, guid),
        });
      } else {
        await mediaWallet.completeDeployment(progress, { replace: setup.replace ?? false });
      }
      await refreshSession();
      finish(true);
    } catch (err) {
      console.error("wallet setup failed", err);
      const failure = describeWalletFailure(err, isPasskeyCancelled(err) ? await detectPasskeySupport() : "unknown");
      setStep({ name: "wallet", progress: "creating-passkey", setup, failure });
    }
  };

  /** A wallet for an account without one: the person's own from another app, or a new one. A setup already begun goes on. */
  const firstWallet = async () => {
    if (linkFrom && !ownerStore.load() && !ownerStore.loadReplacement()) setStep({ name: "choose" });
    else await setUp({ type: "wallet-setup" });
  };

  // Someone already signed in: their wallet may be missing, or its setup may have stopped halfway.
  useEffect(() => {
    if (checkedSession.current || isLoading || (hasWallet && isDeployed === null)) return;
    checkedSession.current = true;
    if (session && (!session.walletAddress || (hasWallet && isDeployed === false))) void firstWallet();
  });

  const waiting = step.name === "email" || (step.name === "wallet" && step.progress === "checking");
  useEffect(() => {
    if (waiting && status === "ready") finish();
  }, [waiting, status]);

  /** False when the address already has an account. */
  const register = async (): Promise<boolean> => {
    if (await api().emailExists(email)) return false;
    try {
      await api().registerEmailAccount(email);
      return true;
    } catch (err) {
      if (err instanceof MedialaneApiError && err.status === 409) return false;
      throw err;
    }
  };

  const submitEmail = async (event: FormEvent) => {
    event.preventDefault();
    if (!isEmailAddress(email)) {
      setStep({ name: "email", error: t("Enter a full email address.") });
      return;
    }
    checkedSession.current = true;
    setStep({ name: "email", busy: true });
    try {
      if (newAccounts === "register" && (await register())) {
        await refreshSession();
        await firstWallet();
        return;
      }
      setStep((await emailCode.send(email)) ? { name: "code" } : { name: "email" });
    } catch (err) {
      setStep({ name: "email", error: describeError(err).message });
    }
  };

  const verifyCode = async (code?: string) => {
    if (!(await emailCode.verify({ code }))) return;
    try {
      await refreshSession();
      const next = await checkWalletStep(wallet);
      if (next.type === "finish") finish();
      else if (next.type === "restore-key") setStep({ name: "restore" });
      else if (next.type === "wallet-setup") await firstWallet();
      else await setUp(next);
    } catch (err) {
      emailCode.fail(describeError(err).message);
    }
  };

  const useAnotherEmail = async () => {
    await fetch("/api/session", { method: "DELETE" });
    await refreshSession();
    setEmail("");
    setStep({ name: "email" });
  };

  if (step.name === "restore") {
    return (
      <Layout>
        <NewBrowserWallet
          wallet={wallet}
          linkFrom={linkFrom}
          onRecovered={() => finish()}
          onStartNew={() => void setUp({ type: "wallet-setup", replace: true })}
          onUseAnotherEmail={() => void useAnotherEmail()}
        />
      </Layout>
    );
  }

  if (step.name === "choose" && linkFrom) {
    return (
      <Layout>
        {step.linking ? null : <p className="text-sm text-muted-foreground">{t("Passports, collectibles and balance come along.")}</p>}
        <LinkAccount wallet={wallet} from={linkFrom} onStarted={() => setStep({ name: "choose", linking: true })} onLinked={() => finish(true)} />
        <Button variant="ghost" size="lg" className="w-full" onClick={() => void setUp({ type: "wallet-setup" })}>
          {t("Create a new account")}
        </Button>
      </Layout>
    );
  }

  if (step.name === "done") {
    return (
      <Layout>
        <p className="flex items-center gap-2 py-2 text-sm text-emerald-500">
          <CheckCircle2 className="h-4 w-4" />
          {t("All set.")}
        </p>
      </Layout>
    );
  }

  if (step.name === "wallet") {
    if (step.progress !== "checking" && step.failure) {
      const { setup, failure } = step;
      return (
        <Layout>
          <Failure>{t(failure.message)}</Failure>
          <p className="text-xs text-muted-foreground">{t("The account is saved. Sign in again anytime to finish.")}</p>
          {failure.canRetry ? (
            <Button onClick={() => void setUp(setup)} size="lg" className="w-full">
              {t("Try again")}
            </Button>
          ) : null}
        </Layout>
      );
    }
    return (
      <Layout>
        <p className="flex items-center gap-2 py-2.5 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          {t(PROGRESS[step.progress])}
        </p>
        {step.progress === "checking" ? null : (
          <p className="text-xs text-muted-foreground">{t("A passkey secures the account.")}</p>
        )}
      </Layout>
    );
  }

  if (step.name === "code") {
    return (
      <Layout>
        <p className="text-sm text-muted-foreground">
          {t("Enter the 6-digit code sent to")} <span className="text-foreground">{email}</span>.
        </p>
        <EmailCodeEntry emailCode={emailCode} onVerify={(code) => void verifyCode(code)} />
      </Layout>
    );
  }

  if (step.name === "choose") return null;

  const error = step.busy ? null : step.error ?? emailCode.state.error;
  return (
    <Layout>
      {error ? <Failure>{error}</Failure> : null}
      <form noValidate onSubmit={(event) => void submitEmail(event)} className="space-y-3">
        <Input
          type="email"
          inputMode="email"
          autoComplete="email"
          aria-label={t("Email")}
          placeholder={t("name@example.com")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={step.busy}
          className="h-12 w-full"
        />
        <Button type="submit" size="lg" className="w-full gap-2" disabled={step.busy || !email}>
          {step.busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {t("Continue")}
        </Button>
      </form>
    </Layout>
  );
}

function Layout({ children }: { children: ReactNode }) {
  return <div className="w-full space-y-3">{children}</div>;
}

function Failure({ children }: { children: ReactNode }) {
  return (
    <Alert variant="destructive" className="w-full">
      <AlertCircle className="h-4 w-4" />
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}
