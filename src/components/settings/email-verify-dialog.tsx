"use client";

import { useState } from "react";
import { Mail, CheckCircle2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../dialog.js";
import { EmailCodeEntry } from "../account/email-code-entry.js";
import { IconTile } from "../icon-tile.js";
import { useEmailCode, type EmailCodeApi } from "../../utils/use-email-code.js";
import { useOnOpen } from "../../utils/use-on-open.js";
import { useT } from "../../i18n/provider.js";

export interface EmailVerifyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  email: string;
  onVerified: () => Promise<void> | void;
  codeApi: () => EmailCodeApi;
  /** The code is already on its way, so none is sent on opening. */
  codeSent?: boolean;
}

export function EmailVerifyDialog({ open, onOpenChange, email, onVerified, codeApi, codeSent }: EmailVerifyDialogProps) {
  const t = useT();
  const emailCode = useEmailCode(email, codeApi);
  const [verified, setVerified] = useState(false);
  const { send, markReady, setCode } = emailCode;

  useOnOpen(open, () => {
    setVerified(false);
    setCode("");
    if (codeSent) markReady();
    else void send();
  });

  const verify = async (code?: string) => {
    const ok = await emailCode.verify({ code, after: onVerified });
    if (!ok) return;
    setVerified(true);
    setTimeout(() => onOpenChange(false), 1200);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => emailCode.state.status !== "verifying" && onOpenChange(next)}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader className="items-center text-center">
          <IconTile className="mb-2">
            {verified ? <CheckCircle2 /> : <Mail />}
          </IconTile>
          <DialogTitle>{verified ? t("All set") : t("Verify the email")}</DialogTitle>
          <DialogDescription>
            {verified
              ? t("Email confirmed.")
              : t("Enter the 6-digit code sent to {email}.", { email })}
          </DialogDescription>
        </DialogHeader>
        {verified ? null : <EmailCodeEntry emailCode={emailCode} onVerify={(code) => void verify(code)} />}
      </DialogContent>
    </Dialog>
  );
}
