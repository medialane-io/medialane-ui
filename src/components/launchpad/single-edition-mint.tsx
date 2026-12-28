"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Boxes, ImagePlus } from "lucide-react";
import { assetHref, collectionHref, getService, profileHref } from "@medialane/sdk";
import { useImageUpload } from "../../utils/use-image-upload.js";
import { ImageUploadField } from "../image-upload-field.js";
import { mintedTokenIdFromReceipt } from "@medialane/sdk/starknet";
import { Form, FormField, FormItem, FormLabel, FormMessage } from "../form.js";
import { ClaimRouteShell } from "../claim-route-shell.js";
import { TransactionSuccess } from "../transaction-success.js";
import { MedialaneCollectionCard } from "../medialane-collection-card.js";
import { TransactionDialog } from "../transaction-dialog.js";
import { WalletRequired } from "../wallet-required.js";
import { useMedialaneApp } from "../medialane-app.js";
import { RewardEarned } from "../rewards/reward-earned.js";
import { DetailsFields } from "../details-fields.js";
import { AssetOptionsFields } from "./asset-options-fields.js";
import { CollectionPicker } from "./collection-picker.js";
import { IP_TYPES } from "../../data/ip.js";
import { DEFAULT_LICENSE, MAX_ROYALTY_PERCENT, licenseTermsSchema, royaltyBps } from "../../utils/license-terms.js";
import { assetDetailsSchema } from "../../utils/launchpad-rules.js";
import { runIntentCalls } from "../../utils/run-intent-calls.js";
import { pinAssetMetadata } from "../../utils/ipfs-upload.js";
import { useCollectionsByOwner } from "../../utils/use-collections.js";
import { useSuggestion } from "../../utils/use-suggestion.js";
import { useTransaction } from "../../utils/use-transaction.js";
import { invalidatePortfolioCache } from "../../utils/portfolio-cache.js";
import type { MetadataField } from "../ip-type-fields.js";
import { useT } from "../../i18n/provider.js";
import { ActionButton } from "../action-button.js";
import { msg } from "../../i18n/translate.js";

const schema = assetDetailsSchema.extend({
  collectionId: z.string().min(1, msg("Select a collection")),
  ipType: z.enum(IP_TYPES),
  license: licenseTermsSchema,
  royalty: z.number().min(0).max(MAX_ROYALTY_PERCENT),
});
type FormValues = z.infer<typeof schema>;

const DEFAULTS: FormValues = {
  collectionId: "",
  name: "",
  description: "",
  link: "",
  ipType: "NFT",
  license: DEFAULT_LICENSE,
  royalty: 0,
};

function suggestedLink(collection: { contractAddress?: string | null } | null): string {
  return collection?.contractAddress ? `https://medialane.io${collectionHref("STARKNET", collection.contractAddress)}` : "";
}

export function SingleEditionMint({ aside }: { aside?: ReactNode }) {
  const t = useT();
  const app = useMedialaneApp();
  const walletAddress = app.walletAddress;
  const tx = useTransaction();
  const { collections: allCollections, isLoading: collectionsLoading } = useCollectionsByOwner(walletAddress ?? null);
  const collections = allCollections.filter((c) => getService(c.service)?.id === "mip-erc721" && c.collectionId != null);

  const upload = useImageUpload();
  const [metadataResetKey, setMetadataResetKey] = useState(0);
  const metadataFieldsRef = useRef<MetadataField[]>([]);

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: DEFAULTS });
  const selectedCollectionId = form.watch("collectionId");
  const selectedCollection = collections.find((c) => c.collectionId === selectedCollectionId) ?? null;

  useEffect(() => {
    if (collections.length > 0 && !form.getValues("collectionId")) form.setValue("collectionId", collections[0]!.collectionId!);
  }, [collections, form]);

  useSuggestion(form.watch("link"), suggestedLink(selectedCollection), (link) => form.setValue("link", link));

  const handleAgain = () => {
    tx.reset();
    const first = collections[0] ?? null;
    form.reset({ ...DEFAULTS, collectionId: first?.collectionId ?? "", link: suggestedLink(first) });
    metadataFieldsRef.current = [];
    setMetadataResetKey((key) => key + 1);
    upload.clear();
  };

  const onSubmit = (values: FormValues) => {
    if (!upload.confirm()) return;
    if (!walletAddress) return;
    void tx.run(async (signer) => {
      await app.ensureSignedIn?.();
      const api = app.getClient().api;
      const pinned = await pinAssetMetadata(api, {
        ...values.license,
        name: values.name,
        description: values.description ?? "",
        externalUrl: values.link,
        creator: walletAddress,
        ipType: values.ipType,
        royalty: String(values.royalty),
        imageUri: upload.uri,
        templateTraits: metadataFieldsRef.current.filter((f) => f.traitType.trim() && f.value.trim()).map((f) => ({ traitType: f.traitType.trim(), value: f.value.trim() })),
      });
      await runIntentCalls(signer, () =>
        api.intents.create("mint", {
          owner: walletAddress,
          collectionId: values.collectionId,
          recipient: walletAddress,
          tokenUri: pinned.uri,
          royaltyBps: royaltyBps(values.royalty),
        }),
      );
      invalidatePortfolioCache(walletAddress);
    });
  };

  const mintedTokenId = tx.receipt && selectedCollection ? mintedTokenIdFromReceipt(tx.receipt, selectedCollection.contractAddress) : null;
  const mintedHref = mintedTokenId && selectedCollection ? assetHref("STARKNET", selectedCollection.contractAddress, mintedTokenId) : null;
  const busy = tx.phase !== "idle" || upload.uploading || collectionsLoading || collections.length === 0;

  return (
    <WalletRequired
      icon={ImagePlus}
      iconClassName="text-brand-blue"
      title={t("Secure your account to create")}
      description={t("Create an immutable NFT with licensing for your content.")}
    >
      <TransactionDialog tx={tx} title={t("Create Single NFT")} workingLabel={t("Creating your NFT…")} firstStepLabel={t("Saving your NFT")}>
        <TransactionSuccess
          name={form.getValues("name") || t("Your NFT")}
          image={upload.preview}
          title={t("NFT created")}
          actions={[
            ...(mintedHref ? [{ href: mintedHref, label: t("View NFT") }] : []),
            { href: "/portfolio/assets", label: t("View portfolio") },
            { label: t("Create another"), onClick: handleAgain },
          ]}
        >
          <RewardEarned actionType="mint_asset" />
        </TransactionSuccess>
      </TransactionDialog>

      <ClaimRouteShell
        icon={<ImagePlus className="h-4 w-4 text-white" />}
        title={t("Create Single NFT")}
        aside={
          <>
            <MedialaneCollectionCard
              image={upload.preview}
              name={form.watch("name")}
              collection={selectedCollection?.name || t("NFT")}
              creator={walletAddress ? `${walletAddress.slice(0, 6)}…${walletAddress.slice(-4)}` : undefined}
              creatorHref={walletAddress ? profileHref({ address: walletAddress }) : undefined}
            />
            {aside}
          </>
        }
      >
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField control={form.control} name="collectionId" render={({ field }) => (
              <FormItem>
                <FormLabel className="flex items-center gap-1.5"><Boxes className="h-4 w-4" />{t("Collection")}</FormLabel>
                <CollectionPicker
                  collections={collections}
                  loading={collectionsLoading}
                  value={field.value}
                  onChange={field.onChange}
                  newCollectionHref="/launchpad/single-editions/collection"
                />
                <FormMessage />
              </FormItem>
            )} />

            <ImageUploadField upload={upload} label={t("Cover image")} alt={t("Preview")} optional />

            <DetailsFields namePlaceholder={t("The title of this digital asset")} descriptionPlaceholder={t("Tell the story behind this NFT")} />

            <AssetOptionsFields key={metadataResetKey} onMetadataFieldsChange={(fields) => { metadataFieldsRef.current = fields; }} />

            <ActionButton solid big type="submit" disabled={busy} className="w-full">
              {t("Create NFT")}
            </ActionButton>
          </form>
        </Form>
      </ClaimRouteShell>
    </WalletRequired>
  );
}
