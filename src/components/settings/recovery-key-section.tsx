"use client";

import { KeyRound } from "lucide-react";
import type { SealedOwner } from "@medialane/sdk/starknet";
import { AccountSection } from "../account/account-section.js";
import type { LoadSealedOwner } from "../account/wallet-types.js";
import { ExportKeySection } from "../wallet/export-key-section.js";
import { saveRecoveryKeySaved } from "../../utils/recovery-state.js";
import { useT } from "../../i18n/provider.js";

export interface RecoveryKeySectionProps {
  loadSealed: LoadSealedOwner;
  unlock: (sealed: SealedOwner) => Promise<string>;
  className?: string;
}

/** Shows the recovery key, and remembers on this browser that it has been shown. */
export function RecoveryKeySection({ loadSealed, unlock, className }: RecoveryKeySectionProps) {
  const t = useT();
  return (
    <AccountSection
      icon={KeyRound}
      title={t("Recovery key")}
      description={t("Save this recovery key to back up and recover the Media Wallet on another device. Store it somewhere safe and offline. Anyone holding it holds the account.")}
      className={className}
    >
      <ExportKeySection
        loadSealed={loadSealed}
        unlock={async (sealed) => {
          const key = await unlock(sealed);
          saveRecoveryKeySaved(sealed.address);
          return key;
        }}
      />
    </AccountSection>
  );
}
