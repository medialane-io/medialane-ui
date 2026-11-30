"use client";

import { useState } from "react";
import { assetHref, getService, type ApiRemixOffer } from "@medialane/sdk";
import { ApproveMintDialog } from "../approve-mint-dialog.js";
import { useMedialaneApp } from "../medialane-app.js";
import { useCollectionsByOwner } from "../../utils/use-collections.js";
import { useMarketplaceTransaction } from "../../utils/marketplace/use-marketplace-transaction.js";
import { approveRemix } from "../../utils/marketplace/remix-approval.js";
import { useT } from "../../i18n/provider.js";

export interface ApproveMintFlowProps {
  offer: ApiRemixOffer | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const isRemixCollection = (service: string | null | undefined, collectionId: string | null | undefined) => {
  const id = getService(service)?.id;
  return id === "mip-erc1155" || (id === "mip-erc721" && collectionId != null);
};

export function ApproveMintFlow({ offer, open, onOpenChange, onSuccess }: ApproveMintFlowProps) {
  const t = useT();
  const { walletAddress, ensureSignedIn } = useMedialaneApp();
  const tx = useMarketplaceTransaction();
  const { collections } = useCollectionsByOwner(walletAddress);
  const [newAssetHref, setNewAssetHref] = useState<string | null>(null);

  return (
    <ApproveMintDialog
      offer={offer}
      open={open}
      onOpenChange={onOpenChange}
      collections={collections.filter((c) => isRemixCollection(c.service, c.collectionId))}
      footerNote={t("Two onchain operations (mint + listing).")}
      newAssetHref={newAssetHref}
      tx={{
        phase: tx.phase,
        txHash: tx.txHash,
        error: tx.error,
        retryable: tx.retryable,
        reset: () => {
          setNewAssetHref(null);
          tx.reset();
        },
      }}
      onApprove={(selected, name) => {
        if (!offer) return;
        const collection = {
          contractAddress: selected.contractAddress,
          collectionId: selected.collectionId ?? null,
          standard: selected.standard === "ERC1155" ? ("ERC1155" as const) : ("ERC721" as const),
        };
        void tx
          .start(async (ctx) => {
            await ensureSignedIn?.();
            const minted = await approveRemix(ctx, { offer, collection, name });
            setNewAssetHref(assetHref("STARKNET", minted.contract, minted.tokenId));
          })
          .then((ok) => {
            if (ok) onSuccess?.();
          });
      }}
    />
  );
}
