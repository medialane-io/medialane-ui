import { plainT } from "../i18n/make-t.js";
import { formatDate } from "../i18n/format.js";
import type { T } from "../i18n/make-t.js";
import type { StatusTone } from "../components/status-pill.js";
import type { RecoveryState } from "./recovery-state.js";

export interface RowStatus {
  value: string;
  tone: StatusTone;
}

export interface EmailStatus {
  email: string;
  verified: boolean;
  deadline?: string | null;
}

export function formatDeadline(iso: string, style: "short" | "long", locale = "en"): string {
  return formatDate(iso, locale === "en" ? "en-GB" : locale, { timeZone: "UTC", day: "numeric", month: style });
}

/** Null while the email is loading. */
export function emailRow(status: EmailStatus | null, t: T = plainT, locale = "en"): RowStatus | null {
  if (status === null) return null;
  if (status.verified) return { value: t("Confirmed"), tone: "ok" };
  return {
    value: status.deadline ? t("Confirm by {date}", { date: formatDeadline(status.deadline, "short", locale) }) : t("Not confirmed"),
    tone: "warn",
  };
}

export function walletRow(isDeployed: boolean | null, t: T = plainT): RowStatus | undefined {
  return isDeployed === false ? { value: t("Setting up"), tone: "warn" } : undefined;
}

export function recoveryRow(state: RecoveryState, t: T = plainT): RowStatus | undefined {
  if (state === "unknown") return undefined;
  return state === "ready" ? { value: t("Ready"), tone: "ok" } : { value: t("Not set up"), tone: "warn" };
}

export interface StatusInput {
  address: string | null;
  email: EmailStatus | null;
  walletDeployed: boolean | null;
  devices: number | null;
  recovery: RecoveryState;
}

export interface StatusHeadline {
  tone: StatusTone;
  text: string;
  href?: string;
}

export interface StatusLine {
  id: "signin" | "wallet" | "devices" | "recovery";
  label: string;
  value: string | null;
  note?: { text: string; tone: StatusTone };
  action?: { label: string; href: string };
}

const shortAddress = (a: string): string => `${a.slice(0, 6)}…${a.slice(-4)}`;

function headline(input: StatusInput, t: T, locale: string): StatusHeadline | null {
  const { email, walletDeployed } = input;
  if (email === null || walletDeployed === null) return null;
  if (!email.verified) {
    const text = email.deadline
      ? t("Confirm the email by {deadline} to keep the account", { deadline: formatDeadline(email.deadline, "long", locale) })
      : t("Confirm the email to keep the account");
    return { tone: "warn", text, href: "/settings/email" };
  }
  if (!walletDeployed) return { tone: "muted", text: t("The wallet is still setting up") };
  return { tone: "ok", text: t("Everything is working") };
}

export function accountStatus(input: StatusInput, t: T = plainT, locale = "en"): { headline: StatusHeadline | null; lines: StatusLine[] } {
  const { address, email, walletDeployed, devices, recovery: state } = input;

  const signin: StatusLine = {
    id: "signin",
    label: t("Sign-in"),
    value: email === null ? null : email.email,
    note: email?.email ? (email.verified ? { text: t("Confirmed"), tone: "ok" } : { text: t("Not confirmed"), tone: "warn" }) : undefined,
  };

  const wallet: StatusLine = {
    id: "wallet",
    label: t("Wallet"),
    value: address && walletDeployed !== null ? shortAddress(address) : null,
    note:
      walletDeployed === null ? undefined : walletDeployed ? { text: t("Live onchain"), tone: "ok" } : { text: t("Setting up"), tone: "muted" },
  };

  const deviceLine: StatusLine = {
    id: "devices",
    label: t("Devices"),
    value: devices === null ? null : t.plural("{count} signing device", "{count} signing devices", devices),
  };

  const recovery: StatusLine = {
    id: "recovery",
    label: t("Recovery"),
    value: state === "unknown" ? null : state === "ready" ? t("Ready") : t("Not set up"),
    action: state === "missing" ? { label: t("Set up"), href: "/settings/recovery" } : undefined,
  };

  return { headline: headline(input, t, locale), lines: [signin, wallet, deviceLine, recovery] };
}
