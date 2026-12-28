"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type * as z from "zod";
import { accountPageUrl, buildCollectionMetadata, collectionHref, getCoordinates, profileHref } from "@medialane/sdk";
import { ImageUploadField } from "../image-upload-field.js";
import { createdCollectionAddress, createdCollectionFromReceipt, deployedCollectionFromReceipt } from "@medialane/sdk/starknet";
import { ActionButton } from "../action-button.js";
import { Form } from "../form.js";
import { DetailsFields } from "../details-fields.js";
import { ClaimRouteShell } from "../claim-route-shell.js";
import { TransactionSuccess } from "../transaction-success.js";
import { MedialaneCollectionCard } from "../medialane-collection-card.js";
import { TransactionDialog } from "../transaction-dialog.js";
import { WalletRequired } from "../wallet-required.js";
import { useMedialaneApp } from "../medialane-app.js";
import { RewardEarned } from "../rewards/reward-earned.js";
import { runIntentCalls } from "../../utils/run-intent-calls.js";
import { serviceCollectionIntent } from "../../utils/launchpad-actions.js";
import { uploadJsonToIpfs } from "../../utils/ipfs-upload.js";
import { useSuggestion } from "../../utils/use-suggestion.js";
import { useTransaction } from "../../utils/use-transaction.js";
import { useImageUpload } from "../../utils/use-image-upload.js";
import { invalidatePortfolioCache } from "../../utils/portfolio-cache.js";
import { suggestLaunchpadSymbol } from "../../utils/launchpad-defaults.js";
import { assetDetailsSchema, symbolField } from "../../utils/launchpad-rules.js";
import type { CollectionCreatePreset } from "./collection-create-presets.js";
import { useT } from "../../i18n/provider.js";

const schema = assetDetailsSchema.extend({
  symbol: symbolField(),
});
type FormValues = z.infer<typeof schema>;

export interface CollectionCreateFormProps {
  preset: CollectionCreatePreset;
  aside?: ReactNode;
}

export function CollectionCreateForm({ preset, aside }: CollectionCreateFormProps) {
  const t = useT();
  const app = useMedialaneApp();
  const walletAddress = app.walletAddress;
  const tx = useTransaction();
  const upload = useImageUpload();
  const [viewHref, setViewHref] = useState<string | null>(null);
  const Icon = preset.icon;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", symbol: "", description: "", link: "" },
  });
  const name = form.watch("name");

  const accountLink = walletAddress ? accountPageUrl(walletAddress) : "";
  useSuggestion(form.watch("link"), accountLink, (link) => form.setValue("link", link));
  useSuggestion(form.watch("symbol"), preset.suggestSymbol ? suggestLaunchpadSymbol(name) : "", (symbol) => form.setValue("symbol", symbol));

  const deployedAddress =
    tx.receipt && preset.service ? deployedCollectionFromReceipt(tx.receipt, preset.service) : null;
  const createdId =
    tx.receipt && !preset.service ? createdCollectionFromReceipt(tx.receipt, getCoordinates("STARKNET").collection721)?.collectionId ?? null : null;

  useEffect(() => {
    if (tx.phase !== "success") return;
    let alive = true;
    const client = app.getClient();
    if (deployedAddress) {
      setViewHref(collectionHref("STARKNET", deployedAddress));
      if (preset.registerAfterDeploy) void client.api.collections.register(deployedAddress).catch(() => {});
    } else if (createdId) {
      createdCollectionAddress(client.provider, getCoordinates("STARKNET").collection721, createdId)
        .then((address) => {
          if (alive && address) setViewHref(collectionHref("STARKNET", address));
        })
        .catch(() => {});
    }
    return () => {
      alive = false;
    };
  }, [tx.phase, deployedAddress, createdId, app, preset.registerAfterDeploy]);

  const handleAgain = () => {
    tx.reset();
    setViewHref(null);
    form.reset({ name: "", symbol: "", description: "", link: accountLink });
    upload.clear();
  };

  const onSubmit = (values: FormValues) => {
    if (!upload.confirm()) return;
    if (!walletAddress) return;
    void tx.run(async (signer) => {
      await app.ensureSignedIn?.();
      const api = app.getClient().api;
      const baseUri = await uploadJsonToIpfs(
        api,
        buildCollectionMetadata({
          name: values.name,
          description: values.description,
          image: upload.uri,
          externalLink: values.link,
          owner: walletAddress,
        }),
      );
      await runIntentCalls(signer, () =>
        serviceCollectionIntent(api, {
          owner: walletAddress,
          name: values.name,
          symbol: values.symbol,
          baseUri,
          service: preset.service ?? undefined,
        }),
      );
      invalidatePortfolioCache(walletAddress);
    });
  };

  const { copy } = preset;
  const busy = tx.phase !== "idle" || upload.uploading;
  const actions = preset.actions({ address: deployedAddress, collectionHref: viewHref });

  return (
    <WalletRequired icon={Icon} iconClassName={preset.iconClass} title={t(preset.signedOut.title)} description={t(preset.signedOut.description)}>
      <TransactionDialog tx={tx} title={t(preset.dialog.title)} workingLabel={t(preset.dialog.workingLabel)} firstStepLabel={t(preset.dialog.firstStepLabel)}>
        <TransactionSuccess
          name={name || t(preset.success.fallbackName)}
          image={upload.preview}
          title={t(preset.success.title)}
          description={preset.success.description && t(preset.success.description)}
          actions={[actions.primary, actions.secondary, { label: t(preset.success.againLabel), onClick: handleAgain }]}
        >
          <RewardEarned actionType={t(preset.success.reward)} />
        </TransactionSuccess>
      </TransactionDialog>

      <ClaimRouteShell
        icon={<Icon className="h-4 w-4 text-white" />}
        title={t(preset.shell.title)}
        aside={
          <>
            <MedialaneCollectionCard
              image={upload.preview}
              name={name}
              collection={form.watch("symbol") || t(preset.cardFallbackSymbol)}
              creator={walletAddress ? `${walletAddress.slice(0, 6)}…${walletAddress.slice(-4)}` : undefined}
              creatorHref={walletAddress ? profileHref({ address: walletAddress }) : undefined}
            />
            {aside}
          </>
        }
      >
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <ImageUploadField
              upload={upload}
              label={t(copy.imageHeading)}
              alt={t(copy.imageHeading)}
              optional
            />

            <DetailsFields
              namePlaceholder={t(copy.namePlaceholder)}
              descriptionPlaceholder={t(copy.descriptionPlaceholder)}
              symbol={{ placeholder: t(copy.symbolPlaceholder), hint: t(copy.symbolHint) }}
            />

            <ActionButton solid big type="submit" disabled={busy} icon={<Icon className="h-4 w-4" />} className="w-full">              {t(copy.submit)}            </ActionButton>
          </form>
        </Form>
      </ClaimRouteShell>
    </WalletRequired>
  );
}
