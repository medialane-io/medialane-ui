"use client";

import { useEffect, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Boxes, ImagePlus } from "lucide-react";
import { assetHref, collectionHref, getService } from "@medialane/sdk";
import { ImageUploadField } from "../image-upload-field.js";
import { mintedTokenIdFromReceipt } from "@medialane/sdk/starknet";
import { Form, FormField, FormItem, FormLabel, FormMessage } from "../form.js";
import { useMedialaneApp } from "../medialane-app.js";
import { DetailsFields } from "../details-fields.js";
import { AssetOptionsFields, ContentTypeField } from "./asset-options-fields.js";
import { CollectionPicker } from "./collection-picker.js";
import { IP_TYPES } from "../../data/ip.js";
import { DEFAULT_LICENSE, MAX_ROYALTY_PERCENT, licenseTermsSchema, royaltyBps } from "../../utils/license-terms.js";
import { assetDetailsSchema } from "../../utils/launchpad-rules.js";
import { runIntentCalls } from "../../utils/run-intent-calls.js";
import { pinAssetMetadata } from "../../utils/ipfs-upload.js";
import { useCollectionsByOwner } from "../../utils/use-collections.js";
import { useSuggestion } from "../../utils/use-suggestion.js";
import { useMetadataFields } from "../../utils/use-metadata-fields.js";
import { useT } from "../../i18n/provider.js";
import { ActionButton } from "../action-button.js";
import { msg } from "../../i18n/translate.js";
import { useCreate } from "../../utils/use-create.js";
import { CreatePage } from "./create-page.js";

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
  const { collections: allCollections, isLoading: collectionsLoading } = useCollectionsByOwner(walletAddress ?? null);
  const collections = allCollections.filter((c) => getService(c.service)?.id === "mip-erc721" && c.collectionId != null);

  const flow = useCreate();
  const { tx, upload, create, reset } = flow;
  const metadata = useMetadataFields();

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: DEFAULTS });
  const selectedCollectionId = form.watch("collectionId");
  const selectedCollection = collections.find((c) => c.collectionId === selectedCollectionId) ?? null;

  useEffect(() => {
    if (collections.length > 0 && !form.getValues("collectionId")) form.setValue("collectionId", collections[0]!.collectionId!);
  }, [collections, form]);

  useSuggestion(form.watch("link"), suggestedLink(selectedCollection), (link) => form.setValue("link", link));

  const handleAgain = () => {
    reset();
    const first = collections[0] ?? null;
    form.reset({ ...DEFAULTS, collectionId: first?.collectionId ?? "", link: suggestedLink(first) });
    metadata.reset();
  };

  const onSubmit = (values: FormValues) => {
    create(async ({ signer, client, api, owner }) => {
      const pinned = await pinAssetMetadata(api, {
        ...values.license,
        name: values.name,
        description: values.description ?? "",
        externalUrl: values.link,
        creator: owner,
        ipType: values.ipType,
        royalty: String(values.royalty),
        imageUri: upload.uri,
        templateTraits: metadata.read(),
      });
      await runIntentCalls(signer, () =>
        client.createIntent("mint", {
          service: "mip-erc721",
          owner,
          collectionId: values.collectionId,
          recipient: owner,
          tokenUri: pinned.uri,
          royaltyBps: royaltyBps(values.royalty),
        }),
      );
    });
  };

  const mintedTokenId = tx.receipt && selectedCollection ? mintedTokenIdFromReceipt(tx.receipt, selectedCollection.contractAddress) : null;
  const mintedHref = mintedTokenId && selectedCollection ? assetHref("STARKNET", selectedCollection.contractAddress, mintedTokenId) : null;
  const busy = flow.busy || collectionsLoading || collections.length === 0;

  return (
    <CreatePage
      flow={flow}
      icon={ImagePlus}
      iconClass="text-brand-blue"
      signedOut={{ title: t("Secure an account to create"), description: t("Create an immutable NFT with its own license.") }}
      title={t("Create Single NFT")}
      dialog={{ title: t("Create Single NFT"), workingLabel: t("Creating the NFT…"), firstStepLabel: t("Saving the NFT") }}
      success={{
        name: form.getValues("name") || t("New NFT"),
        title: t("NFT created"),
        reward: "mint_asset",
        actions: [
          mintedHref ? { href: mintedHref, label: t("View NFT") } : undefined,
          { href: "/portfolio/assets", label: t("View portfolio") },
          { label: t("Create another"), onClick: handleAgain },
        ],
      }}
      card={{ name: form.watch("name"), collection: selectedCollection?.name || t("NFT") }}
      aside={aside}
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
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

          <DetailsFields namePlaceholder={t("The title of this digital asset")} descriptionPlaceholder={t("Tell the story behind this NFT")}>
            <ContentTypeField key={metadata.resetKey} onMetadataFieldsChange={metadata.setLinks} />
            <ImageUploadField upload={upload} label={t("Cover image")} alt={t("Preview")} optional />
          </DetailsFields>

          <AssetOptionsFields key={metadata.resetKey} onMetadataFieldsChange={metadata.setDetails} />

          <ActionButton ring big type="submit" disabled={busy} className="w-full">
            {t("Create NFT")}
          </ActionButton>
        </form>
      </Form>
    </CreatePage>
  );
}
