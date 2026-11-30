"use client";

import { TransferDialog as TransferDialogView } from "../transfer-dialog.js";
import { useMarketplaceTransaction } from "../../utils/marketplace/use-marketplace-transaction.js";
import { transferNft } from "../../utils/marketplace/intents.js";
import { useMedialaneApp } from "../medialane-app.js";
import { useResolvedTokenStandard } from "../../utils/marketplace/use-resolved-token-standard.js";
import { useImageUrl } from "../../utils/use-image-url.js";
import { useT } from "../../i18n/provider.js";

export interface TransferAssetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contractAddress: string;
  tokenId: string;
  tokenName?: string;
  tokenImage?: string | null;
  onSuccess?: () => void;
  hasActiveListing?: boolean;
  tokenStandard?: "ERC721" | "ERC1155" | "UNKNOWN";
}

export function TransferAssetDialog({
  open,
  onOpenChange,
  contractAddress,
  tokenId,
  tokenName,
  tokenImage,
  onSuccess,
  hasActiveListing,
  tokenStandard,
}: TransferAssetDialogProps) {
  const t = useT();
  const { walletAddress, connectLabel } = useMedialaneApp();
  const resolveImage = useImageUrl();
  const tx = useMarketplaceTransaction();
  const { tokenStandard: resolvedStandard } = useResolvedTokenStandard(contractAddress, tokenStandard);

  return (
    <TransferDialogView
      open={open}
      onOpenChange={onOpenChange}
      tokenId={tokenId}
      tokenName={tokenName}
      tokenImage={resolveImage(tokenImage)}
      hasActiveListing={hasActiveListing}
      walletAddress={walletAddress}
      canTransfer={walletAddress !== null}
      connectLabel={t("{label} to transfer", { label: connectLabel ?? t("Connect") })}
      footerNote={t("Transfer is recorded permanently onchain.")}
      tx={{ phase: tx.phase, txHash: tx.txHash, error: tx.error, retryable: tx.retryable, reset: tx.reset }}
      onTransfer={(toAddress) => {
        void tx.start((ctx) => transferNft(ctx, { contractAddress, tokenId, toAddress, tokenStandard: resolvedStandard }));
      }}
      onSuccess={onSuccess}
    />
  );
}
