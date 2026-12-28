"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useT } from "../../i18n/provider.js";
import type { AppWallet } from "../../utils/app-wallet.js";
import { describeError } from "../../utils/describe-error.js";
import { useSession } from "../../utils/use-session.js";
import { Button } from "../button.js";
import { Textarea } from "../textarea.js";

/** Writes to support from the signed-in account. Replies go to its email. */
export function SupportForm({ wallet, onBack }: { wallet: AppWallet; onBack: () => void }) {
  const t = useT();
  const email = useSession().session?.email;
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    setSending(true);
    setError(null);
    try {
      await wallet.getClient().api.account.contactSupport({ message: message.trim() || undefined });
      setSent(true);
    } catch (err) {
      setError(describeError(err).message);
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="w-full space-y-4">
        <p className="text-sm text-muted-foreground">
          {t("Support replies to")} <span className="text-foreground">{email}</span>.
        </p>
        <Button variant="ghost" className="w-full" onClick={onBack}>
          {t("Back")}
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full space-y-4">
      <div className="space-y-1">
        <p className="text-sm font-medium">{t("Contact support")}</p>
        <p className="text-sm text-muted-foreground">
          {t("Replies go to")} <span className="text-foreground">{email}</span>.
        </p>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="support-message" className="text-xs text-muted-foreground">
          {t("What happened? (optional)")}
        </label>
        <Textarea
          id="support-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={2000}
          rows={5}
          disabled={sending}
        />
      </div>
      {error && <p className="text-sm text-destructive">{t(error)}</p>}
      <Button className="w-full" onClick={() => void send()} disabled={sending}>
        {sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {t("Send")}
      </Button>
      <Button variant="ghost" className="w-full" onClick={onBack} disabled={sending}>
        {t("Back")}
      </Button>
    </div>
  );
}
