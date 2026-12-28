"use client";

import { Input } from "../input.js";
import { useT } from "../../i18n/provider.js";
import { readRecoveryKey } from "../../utils/recovery-key.js";

export function RecoveryKeyInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const t = useT();
  return (
    <>
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="medialane-recovery:v1:…"
        autoComplete="off"
        spellCheck={false}
        aria-label={t("Recovery key")}
        className="font-mono text-xs"
      />
      {value.trim() && !readRecoveryKey(value) ? (
        <p className="text-sm text-destructive">{t("Paste the full medialane-recovery key.")}</p>
      ) : null}
    </>
  );
}
