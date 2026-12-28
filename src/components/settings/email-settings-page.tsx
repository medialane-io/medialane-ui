"use client";

import { useState } from "react";
import { Loader2, Mail } from "lucide-react";
import type { AccountApi } from "@medialane/sdk";
import { AccountSection } from "../account/account-section.js";
import { Button } from "../button.js";
import { Input } from "../input.js";
import { StatusPill } from "../status-pill.js";
import { describeError } from "../../utils/describe-error.js";
import { formatDeadline } from "../../utils/settings-status.js";
import { refreshSession, useSessionEmail } from "../../utils/use-session.js";
import type { EmailCodeApi } from "../../utils/use-email-code.js";
import { useLocale, useT } from "../../i18n/provider.js";
import { EmailVerifyDialog } from "./email-verify-dialog.js";
import { SettingsPage } from "./settings-shell.js";

export interface EmailSettingsPageProps {
  api: () => Pick<AccountApi, "changeMyEmail"> & EmailCodeApi;
}

/** Settings > Email. */
export function EmailSettingsPage({ api }: EmailSettingsPageProps) {
  const status = useSessionEmail();
  const t = useT();
  const locale = useLocale();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [input, setInput] = useState("");
  const [changeStatus, setChangeStatus] = useState<"idle" | "saving" | "error">("idle");
  const [changeError, setChangeError] = useState<string | null>(null);

  async function handleChange() {
    const email = input.trim();
    if (!email) return;
    setChangeStatus("saving");
    setChangeError(null);
    try {
      await api().changeMyEmail(email);
      await refreshSession();
      setEditOpen(false);
      setInput("");
      setChangeStatus("idle");
      setCodeSent(true);
      setDialogOpen(true);
    } catch (err) {
      setChangeStatus("error");
      setChangeError(describeError(err).message);
    }
  }

  function cancelEdit() {
    setEditOpen(false);
    setInput("");
    setChangeStatus("idle");
    setChangeError(null);
  }

  return (
    <SettingsPage title={t("Email")} subtitle={t("Used only for account notices and signing back in.")} icon={<Mail className="h-4 w-4 text-white" />}>
      <AccountSection
        icon={Mail}
        title={t("Account email")}
      >
        {editOpen ? (
          <div className="space-y-3">
            <Input
              type="email"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setChangeStatus("idle");
                setChangeError(null);
              }}
              placeholder={t("name@example.com")}
              disabled={changeStatus === "saving"}
              className="w-full"
              onKeyDown={(e) => e.key === "Enter" && input.trim() && void handleChange()}
            />
            <div className="flex gap-2">
              <Button onClick={handleChange} disabled={!input.trim() || changeStatus === "saving"} className="flex-1 sm:flex-none">
                {changeStatus === "saving" ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
                {t("Save")}
              </Button>
              <Button variant="ghost" onClick={cancelEdit} disabled={changeStatus === "saving"}>
                {t("Cancel")}
              </Button>
            </div>
            {changeStatus === "error" && changeError ? <p className="text-sm text-destructive">{changeError}</p> : null}
            <p className="text-xs text-muted-foreground">{t("The new email needs verification.")}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {status ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="min-w-0 truncate text-sm text-foreground">{status.email}</span>
                  {status.verified ? (
                    <StatusPill tone="ok">{t("Verified")}</StatusPill>
                  ) : (
                    <StatusPill tone="warn">{t("Not verified")}</StatusPill>
                  )}
                </div>
                {!status.verified && status.deadline ? (
                  <p className="text-sm text-muted-foreground">{t("Please confirm by {formatDeadline}.", { formatDeadline: formatDeadline(status.deadline, "long", locale) })}</p>
                ) : null}
              </>
            ) : (
              <p className="text-sm text-muted-foreground">{t("Loading…")}</p>
            )}
            <div className="flex flex-wrap gap-2">
              {status && !status.verified ? (
                <Button
                  variant="soft"
                  onClick={() => {
                    setCodeSent(false);
                    setDialogOpen(true);
                  }}
                >
                  {t("Verify email")}
                </Button>
              ) : null}
              <Button
                variant="ghost"
                onClick={() => {
                  setEditOpen(true);
                  setInput(status?.email ?? "");
                }}
              >
                {t("Change email")}
              </Button>
            </div>
          </div>
        )}
      </AccountSection>

      {status ? (
        <EmailVerifyDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          email={status.email}
          onVerified={async () => void (await refreshSession())}
          codeApi={api}
          codeSent={codeSent}
        />
      ) : null}
    </SettingsPage>
  );
}
