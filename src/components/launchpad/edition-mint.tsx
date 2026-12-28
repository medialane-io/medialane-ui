"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Sparkles } from "lucide-react";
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
import type { MetadataField } from "../ip-type-fields.js";
import { AssetOptionsFields } from "./asset-options-fields.js";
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
  recipient: "",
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
  const [metadataResetKey, setMetadataResetKey] = useState(0);
  const metadataFieldsRef = useRef<MetadataField[]>([]);

  const form = useForm<EditionMintValues>({ resolver: zodResolver(editionMintSchema), defaultValues: DEFAULTS });

  useEffect(() => {
    if (walletAddress && !form.getValues("recipient")) form.setValue("recipient", walletAddress);
  }, [walletAddress, form]);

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
    metadataFieldsRef.current = [];
    setMetadataResetKey((key) => key + 1);
    form.reset({ ...DEFAULTS, recipient: walletAddress ?? "", link: collectionLink });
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
        templateTraits: metadataFieldsRef.current,
      });
      await runIntentCalls(signer, () =>
        client.createIntent("mint", {
          service: "mip-erc1155",
          owner,
          recipient: values.recipient,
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
      signedOut={{ title: t("Secure your account to create"), description: t("Secure your account to create Limited Edition NFTs.") }}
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
      dialog={{ title: t("Create Limited Edition NFT"), workingLabel: t("Creating your Limited Edition NFT…"), firstStepLabel: t("Saving details") }}
      success={{
        name: form.getValues("name") || t("Your NFT"),
        title: t("Limited Edition NFT created"),
        description: t("Your copies are saved permanently with their license terms."),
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
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <ImageUploadField upload={upload} label={t("Cover image")} alt={t("Cover image")} />

          <DetailsFields namePlaceholder={t("The title of this digital asset")} descriptionPlaceholder={t("Tell the story behind this NFT")} />

          <FormField control={form.control} name="value" render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Copies")}</FormLabel>
              <FormControl>
                <Input type="number" min={1} placeholder="1" className="max-w-[180px]" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />

          <FormField control={form.control} name="recipient" render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Send to")}</FormLabel>
              <FormControl>
                <Input placeholder={t("Wallet address")} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />

          <AssetOptionsFields key={metadataResetKey} onMetadataFieldsChange={(fields) => { metadataFieldsRef.current = fields; }} />

          <ActionButton solid big type="submit" disabled={flow.busy} icon={<Sparkles className="h-4 w-4" />} className="w-full">
            {t("Create Limited Edition NFT")}
          </ActionButton>
        </form>
      </Form>
    </CreatePage>
  );
}
