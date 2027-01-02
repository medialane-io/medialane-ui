"use client";

import { PageContainer } from "../page-container.js";
import { PageState } from "../page-state.js";
import { PageHeaderSkeleton } from "../page-header.js";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { collectionHref, normalizeAddress } from "@medialane/sdk";
import Link from "../link.js";
import { Button } from "../button.js";
import { ActionButton } from "../action-button.js";
import { Input } from "../input.js";
import { Skeleton } from "../skeleton.js";
import { CollapsibleSection } from "../collapsible-section.js";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "../form.js";
import { DetailsFields } from "../details-fields.js";
import { LicenseFields, RoyaltyInput } from "../license-fields.js";
import { DEFAULT_LICENSE, MAX_ROYALTY_PERCENT, licenseTermsSchema, royaltyBps } from "../../utils/license-terms.js";
import { runIntentsCalls } from "../../utils/run-intent-calls.js";
import { dateToUnixTimestamp, tierIntents, tierTraits } from "../../utils/launchpad-actions.js";
import { assetDetailsSchema, positiveIntegerField } from "../../utils/launchpad-rules.js";
import { pinAssetMetadata } from "../../utils/ipfs-upload.js";
import { useCollection } from "../../utils/use-collections.js";
import { useCollectionProfile } from "../../utils/use-profiles.js";
import { useSuggestion } from "../../utils/use-suggestion.js";
import { ImageUploadField } from "../image-upload-field.js";
import type { TierMintPreset } from "./tier-mint-presets.js";
import { useT } from "../../i18n/provider.js";
import { useCreate } from "../../utils/use-create.js";
import { CreatePage } from "./create-page.js";

function makeSchema(preset: TierMintPreset) {
  return assetDetailsSchema.extend({
    maxSupply: positiveIntegerField(preset.copy.supplyRequired),
    royalty: z.number().min(0).max(MAX_ROYALTY_PERCENT).default(2.5),
    license: licenseTermsSchema,
    startDate: z.string().optional(),
    endDate: z.string().optional(),
  });
}
type FormValues = z.infer<ReturnType<typeof makeSchema>>;

export interface TierMintFormProps {
  contract: string;
  preset: TierMintPreset;
}

export function TierMintForm({ contract: rawContract, preset }: TierMintFormProps) {
  const t = useT();
  const flow = useCreate();
  const { owner: address, upload, create, reset } = flow;
  const contract = normalizeAddress("STARKNET", rawContract);
  const { collection, isLoading } = useCollection(contract);
  const { profile, isLoading: profileLoading } = useCollectionProfile(preset.suggestExternalLink ? contract : undefined);
  const [licensingOpen, setLicensingOpen] = useState(false);
  const Icon = preset.icon;

  const form = useForm<z.input<ReturnType<typeof makeSchema>>, unknown, FormValues>({
    resolver: zodResolver(makeSchema(preset)),
    defaultValues: {
      name: "", description: "", link: "",
      maxSupply: "100", royalty: 2.5, license: DEFAULT_LICENSE,
    },
  });

  const collectionLink = `https://medialane.io${profile?.slug ? `/collection/${profile.slug}` : collectionHref("STARKNET", contract)}`;
  useSuggestion(form.watch("link"), preset.suggestExternalLink && !profileLoading ? collectionLink : "", (link) => form.setValue("link", link));

  const isOwner = !!address && !!collection?.owner && normalizeAddress("STARKNET", address) === normalizeAddress("STARKNET", collection.owner);

  const handleAgain = () => {
    reset();
    form.reset({ ...form.getValues(), name: "", description: "", maxSupply: "100" });
  };

  const onSubmit = (values: FormValues) => {
    create(async ({ signer, client, api, owner }) => {
      const pinned = await pinAssetMetadata(api, {
        ...values.license,
        name: values.name,
        description: values.description ?? "",
        imageUri: upload.uri,
        externalUrl: values.link,
        ipType: "NFT",
        royalty: String(values.royalty),
        creator: owner,
        templateTraits: tierTraits(preset.traitType, values.maxSupply, contract),
      });
      const intents = await tierIntents(client, {
        owner,
        contract,
        service: preset.service,
        tierId: await preset.predictNextId(api, contract),
        maxSupply: values.maxSupply,
        startTime: dateToUnixTimestamp(values.startDate),
        endTime: dateToUnixTimestamp(values.endDate),
        royaltyBps: royaltyBps(values.royalty),
        metadataUri: pinned.uri,
      });
      await runIntentsCalls(signer, intents);
    }, preset.copy.imageRequired);
  };

  const instead = isLoading ? (
    <PageContainer variant="narrow" className="space-y-8">
      <PageHeaderSkeleton />
      <Skeleton className="h-32 w-full rounded-2xl" />
      <Skeleton className="h-64 w-full rounded-2xl" />
    </PageContainer>
  ) : !collection ? (
    <PageState icon={AlertCircle} description={t("Collection not found.")}>
      <Button asChild variant="soft" size="sm"><Link href={preset.back.href}>{t(preset.back.label)}</Link></Button>
    </PageState>
  ) : !isOwner ? (
    <PageState icon={Icon} description={t(preset.notOwner.message)}>
      <Button asChild variant="soft" size="sm"><Link href={preset.notOwner.back.href}>{t(preset.notOwner.back.label)}</Link></Button>
    </PageState>
  ) : undefined;

  return (
    <CreatePage
      flow={flow}
      icon={Icon}
      iconClass={preset.iconClass}
      signedOut={{ title: t(preset.signedOut.title), description: t(preset.signedOut.description) }}
      instead={instead}
      title={t(preset.shell.title)}
      subtitle={preset.shell.subtitle(collection?.name ?? null, t)}
      dialog={{ title: t(preset.dialog.title), workingLabel: t(preset.dialog.workingLabel), firstStepLabel: t(preset.dialog.firstStepLabel) }}
      success={{
        name: form.getValues("name"),
        title: t(preset.success.title),
        description: t(preset.success.description),
        reward: "launch_launchpad",
        actions: [{ href: collectionHref("STARKNET", contract), label: t("View collection") }, { label: t(preset.success.againLabel), onClick: handleAgain }],
      }}
      card={{ name: form.watch("name"), collection: collection?.symbol || t(preset.cardFallbackSymbol) }}
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit, () => { upload.confirm(preset.copy.imageRequired); })} className="space-y-8">
          <DetailsFields namePlaceholder={t(preset.copy.namePlaceholder)} descriptionPlaceholder={t(preset.copy.descriptionPlaceholder)}>
            <ImageUploadField upload={upload} label={t(preset.copy.imageHeading)} alt={t(preset.copy.imageAlt)} />
          </DetailsFields>

          <CollapsibleSection open={licensingOpen} onOpenChange={setLicensingOpen} tone="orange" icon={<ShieldCheck />} label={t("License terms")}>
            <FormField control={form.control} name="license" render={({ field }) => (
              <LicenseFields value={field.value} onChange={field.onChange} />
            )} />
          </CollapsibleSection>

          <div className="grid grid-cols-2 gap-4">
            <FormField control={form.control} name="maxSupply" render={({ field }) => (
              <FormItem>
                <FormLabel>{t(preset.copy.supplyLabel)}</FormLabel>
                <FormControl><Input type="number" min="1" placeholder="100" {...field} /></FormControl>
                <FormDescription>{t("They are added to the creator's account.")}</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="royalty" render={({ field }) => (
              <FormItem>
                <FormLabel>{t("Royalty % (0–50)")}</FormLabel>
                <FormControl><RoyaltyInput placeholder="2.5" value={field.value ?? 0} onChange={field.onChange} /></FormControl>
                <FormDescription>{t("On secondary sales.")}</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField control={form.control} name="startDate" render={({ field }) => (
              <FormItem>
                <FormLabel>{t("Valid from")} <span className="text-muted-foreground font-normal">{t("(optional)")}</span></FormLabel>
                <FormControl><Input type="datetime-local" {...field} /></FormControl>
                <FormDescription>{t("Creating and selling can start before this date.")}</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="endDate" render={({ field }) => (
              <FormItem>
                <FormLabel>{t("Valid until")} <span className="text-muted-foreground font-normal">{t("(optional)")}</span></FormLabel>
                <FormControl><Input type="datetime-local" {...field} /></FormControl>
                <FormDescription>{t(preset.copy.validUntilHint)}</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
          </div>

          <ActionButton ring big type="submit" disabled={flow.busy} icon={<Icon className="h-4 w-4" />} className="w-full">              {t(preset.copy.submit)}            </ActionButton>
        </form>
      </Form>
    </CreatePage>
  );
}
