"use client";

import type { ElementType, ReactNode } from "react";
import { profileHref } from "@medialane/sdk";
import type { CreateFlow } from "../../utils/use-create.js";
import { ClaimRouteShell } from "../claim-route-shell.js";
import { MedialaneCollectionCard } from "../medialane-collection-card.js";
import { RewardEarned } from "../rewards/reward-earned.js";
import { TransactionDialog } from "../transaction-dialog.js";
import { TransactionSuccess, type TransactionSuccessProps } from "../transaction-success.js";
import { WalletRequired } from "../wallet-required.js";

export interface CreatePageProps {
  flow: CreateFlow;
  icon: ElementType;
  iconClass: string;
  signedOut: { title: string; description: string };
  title: string;
  subtitle?: string;
  headerAccessory?: ReactNode;
  dialog: { title: string; workingLabel: string; firstStepLabel: string };
  /** `reward` names the action that earns XP. */
  success: Omit<TransactionSuccessProps, "txHash"> & { reward?: string };
  /** A preview of the new asset, beside the form. */
  card?: { name: string; collection: string; serial?: string };
  aside?: ReactNode;
  /** Shown to a signed-in person in place of the form: loading, not found, not the owner. */
  instead?: ReactNode;
  children: ReactNode;
}

/** The page around every creation form: sign-in, header, preview, progress and success. */
export function CreatePage({ flow, icon: Icon, iconClass, signedOut, title, subtitle, headerAccessory, dialog, success, card, aside, instead, children }: CreatePageProps) {
  const { owner, tx, upload } = flow;
  const { reward, children: successExtra, ...result } = success;

  return (
    <WalletRequired icon={Icon} iconClassName={iconClass} title={signedOut.title} description={signedOut.description}>
      {instead ?? (
        <>
          <TransactionDialog tx={tx} {...dialog}>
            <TransactionSuccess image={upload.preview} {...result}>
              {successExtra}
              {reward && <RewardEarned actionType={reward} />}
            </TransactionSuccess>
          </TransactionDialog>

          <ClaimRouteShell
            icon={<Icon className="h-4 w-4 text-white" />}
            title={title}
            subtitle={subtitle}
            headerAccessory={headerAccessory}
            aside={
              card ? (
                <>
                  <MedialaneCollectionCard
                    image={upload.preview}
                    {...card}
                    creator={owner ? `${owner.slice(0, 6)}…${owner.slice(-4)}` : undefined}
                    creatorHref={owner ? profileHref({ address: owner }) : undefined}
                  />
                  {aside}
                </>
              ) : (
                aside
              )
            }
          >
            {children}
          </ClaimRouteShell>
        </>
      )}
    </WalletRequired>
  );
}
