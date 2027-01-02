"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Sparkles, Stamp } from "lucide-react";
import { PageState } from "../page-state.js";
import { assetHref, collectionHref, normalizeAddress } from "@medialane/sdk";
import { mintedTokenIdFromReceipt } from "@medialane/sdk/starknet";
import Link from "../link.js";
import { Button } from "../button.js";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "../form.js";
import { ActionButton } from "../action-button.js";
import { DetailsFields } from "../details-fields.js";
import { ImageUploadField } from "../image-upload-field.js";
import { Input } from "../input.js";
import { useMedialaneApp } from "../medialane-app.js";
import { useMetadataFields } from "../../utils/use-metadata-fields.js";
import { AssetOptionsFields, ContentTypeField } from "./asset-options-fields.js";
import { editionMintSchema, type EditionMintValues } from "./edition-mint-schema.js";
import { runIntentCalls } from "../../utils/run-intent-calls.js";
import { pinAssetMetadata } from "../../utils/ipfs-upload.js";
import { useSuggestion } from "../../utils/use-suggestion.js";
import { DEFAULT_LICENSE, royaltyBps } from "../../utils/license-terms.js";
import { useT } from "../../i18n/provider.js";
import { msg } from "../../i18n/translate.js";
import { useCreate } from "../../utils/use-create.js";
import { CreatePage } from "./create-page.js";

const DEFAULTS: EditionMintValues = {
  value: "1",
  name: "",
  description: "",
  link: "",
  ipType: "NFT",
  license: DEFAULT_LICENSE,
  royalty: 0,
};

export function EditionMint({ contract: rawContract, aside }: { contract: string; aside?: ReactNode }) {
  const t = useT();
  const app = useMedialaneApp();
  const walletAddress = app.walletAddress;
  const collectionAddress = normalizeAddress("STARKNET", rawContract);
  const flow = useCreate();
  const { tx, upload, create, reset } = flow;
  const [ownerCheck, setOwnerCheck] = useState<"loading" | "ok" | "denied">("loading");
  const [collectionName, setCollectionName] = useState<string | null>(null);
  const metadata = useMetadataFields();

  const form = useForm<EditionMintValues>({ resolver: zodResolver(editionMintSchema), defaultValues: DEFAULTS });

  const collectionLink = `https://medialane.io${collectionHref("STARKNET", collectionAddress)}`;
  useSuggestion(form.watch("link"), collectionLink, (link) => form.setValue("link", link));

  useEffect(() => {
    if (!walletAddress) return;
    app
      .getClient()
      .api.collections.get(collectionAddress)
      .then((data) => {
        const owner = data.owner ? normalizeAddress("STARKNET", data.owner) : null;
        setCollectionName(data.name ?? null);
        setOwnerCheck(owner === normalizeAddress("STARKNET", walletAddress) ? "ok" : "denied");
      })
      .catch(() => setOwnerCheck("denied"));
  }, [app, walletAddress, collectionAddress]);

  const handleAgain = () => {
    reset();
    metadata.reset();
    form.reset({ ...DEFAULTS, link: collectionLink });
  };

  const onSubmit = (values: EditionMintValues) => {
    create(async ({ signer, client, api, owner }) => {
      const pinned = await pinAssetMetadata(api, {
        ...values.license,
        name: values.name,
        description: values.description ?? "",
        imageUri: upload.uri,
        externalUrl: values.link,
        ipType: values.ipType,
        royalty: String(values.royalty),
        creator: owner,
        templateTraits: metadata.read(),
      });
      await runIntentCalls(signer, () =>
        client.createIntent("mint", {
          service: "mip-erc1155",
          owner,
          recipient: owner,
          collectionContract: collectionAddress,
          tokenUri: pinned.uri,
          value: values.value,
          royaltyBps: royaltyBps(values.royalty),
        }),
      );
    }, msg("Upload an image first."));
  };

  const mintedTokenId = tx.receipt ? mintedTokenIdFromReceipt(tx.receipt, collectionAddress) : null;

  return (
    <CreatePage
      flow={flow}
      icon={Sparkles}
      iconClass="text-brand-purple"
      signedOut={{ title: t("Secure an account to create"), description: t("Secure an account to create Limited Edition NFTs.") }}
      instead={
        ownerCheck === "denied" ? (
          <PageState icon={Sparkles} title={t("Owner only")} description={t("Only the collection owner can create here.")}>
            <Button asChild variant="soft">
              <Link href="/launchpad">{t("Back to Launchpad")}</Link>
            </Button>
          </PageState>
        ) : undefined
      }
      title={t("Create Limited Edition NFT")}
      headerAccessory={
        collectionName ? (
          <div data-testid="collection-name" className="panel flex items-center gap-2 px-3 py-2 max-w-full">
            <span className="text-xs text-foreground/80 truncate">{collectionName}</span>
          </div>
        ) : undefined
      }
      dialog={{ title: t("Create Limited Edition NFT"), workingLabel: t("Creating the Limited Edition NFT…"), firstStepLabel: t("Saving details") }}
      success={{
        name: form.getValues("name") || t("New NFT"),
        title: t("Limited Edition NFT created"),
        description: t("The copies are saved permanently with their license terms."),
        reward: "mint_asset",
        actions: [
          mintedTokenId ? { href: assetHref("STARKNET", collectionAddress, mintedTokenId), label: t("View NFT") } : undefined,
          { href: "/portfolio/assets", label: t("View portfolio") },
          { label: t("Create another"), onClick: handleAgain },
        ],
      }}
      card={{
        name: form.watch("name"),
        collection: t("Limited Edition NFT"),
        serial: Number(form.watch("value")) > 1 ? t("{count} copies", { count: form.watch("value") }) : undefined,
      }}
      aside={aside}
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <DetailsFields namePlaceholder={t("The title of this digital asset")} descriptionPlaceholder={t("Tell the story behind this NFT")}>
            <ContentTypeField key={metadata.resetKey} onMetadataFieldsChange={metadata.setLinks} />
            <ImageUploadField upload={upload} label={t("Cover image")} alt={t("Cover image")} />
          </DetailsFields>

          <FormField control={form.control} name="value" render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Copies")}</FormLabel>
              <FormControl>
                <Input type="number" min={1} placeholder="1" className="max-w-[180px]" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />

          <AssetOptionsFields key={metadata.resetKey} onMetadataFieldsChange={metadata.setDetails} />

          <ActionButton ring big type="submit" disabled={flow.busy} icon={<Stamp className="h-4 w-4" />} className="w-full">
            {t("Mint Limited Edition")}
          </ActionButton>
        </form>
      </Form>
    </CreatePage>
  );
}
