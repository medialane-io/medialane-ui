"use client";

import { PageContainer } from "../page-container.js";
import { PageState } from "../page-state.js";
import { PageHeaderSkeleton } from "../page-header.js";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { collectionHref, normalizeAddress, profileHref } from "@medialane/sdk";
import { FIELD_LIMITS } from "../../utils/field-limits.js";
import Link from "../link.js";
import { Button } from "../button.js";
import { ActionButton } from "../action-button.js";
import { Input } from "../input.js";
import { Textarea } from "../textarea.js";
import { Skeleton } from "../skeleton.js";
import { CollapsibleSection } from "../collapsible-section.js";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "../form.js";
import { LicenseFields, RoyaltyInput } from "../license-fields.js";
import { ClaimRouteShell } from "../claim-route-shell.js";
import { TransactionSuccess } from "../transaction-success.js";
import { MedialaneCollectionCard } from "../medialane-collection-card.js";
import { TransactionDialog } from "../transaction-dialog.js";
import { WalletRequired } from "../wallet-required.js";
import { useMedialaneApp } from "../medialane-app.js";
import { RewardEarned } from "../rewards/reward-earned.js";
import { DEFAULT_LICENSE, MAX_ROYALTY_PERCENT, licenseTermsSchema, royaltyBps } from "../../utils/license-terms.js";
import { runIntentsCalls } from "../../utils/run-intent-calls.js";
import { dateToUnixTimestamp, tierIntents, tierTraits } from "../../utils/launchpad-actions.js";
import { positiveIntegerField, webLinkField } from "../../utils/launchpad-rules.js";
import { pinAssetMetadata } from "../../utils/ipfs-upload.js";
import { useCollection } from "../../utils/use-collections.js";
import { useCollectionProfile } from "../../utils/use-profiles.js";
import { useTransaction } from "../../utils/use-transaction.js";
import { useImageUpload } from "../../utils/use-image-upload.js";
import { ImageUploadField } from "../image-upload-field.js";
import type { TierMintPreset } from "./tier-mint-presets.js";
import { useT } from "../../i18n/provider.js";

function makeSchema(preset: TierMintPreset) {
  return z.object({
    name: z.string().min(1, preset.copy.nameRequired).max(FIELD_LIMITS.name),
    description: z.string().max(FIELD_LIMITS.description).optional(),
    external_url: webLinkField(),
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
  const app = useMedialaneApp();
  const address = app.walletAddress;
  const contract = normalizeAddress("STARKNET", rawContract);
  const { collection, isLoading } = useCollection(contract);
  const { profile, isLoading: profileLoading } = useCollectionProfile(preset.suggestExternalLink ? contract : undefined);
  const tx = useTransaction();
  const upload = useImageUpload();
  const [licensingOpen, setLicensingOpen] = useState(false);
  const Icon = preset.icon;

  const form = useForm<z.input<ReturnType<typeof makeSchema>>, unknown, FormValues>({
    resolver: zodResolver(makeSchema(preset)),
    defaultValues: {
      name: "", description: "", external_url: "",
      maxSupply: "100", royalty: 2.5, license: DEFAULT_LICENSE,
    },
  });

  useEffect(() => {
    if (!preset.suggestExternalLink || profileLoading) return;
    const suggested = profile?.slug ? `https://medialane.io/collection/${profile.slug}` : `https://medialane.io${collectionHref("STARKNET", contract)}`;
    if (!form.getValues("external_url")) form.setValue("external_url", suggested);
  }, [contract, profileLoading, profile?.slug, form, preset.suggestExternalLink]);

  const isOwner = !!address && !!collection?.owner && normalizeAddress("STARKNET", address) === normalizeAddress("STARKNET", collection.owner);

  const handleAgain = () => {
    tx.reset();
    form.reset({ ...form.getValues(), name: "", description: "", maxSupply: "100" });
    upload.clear();
  };

  const onSubmit = (values: FormValues) => {
    if (!upload.confirm(preset.copy.imageRequired)) return;
    if (!address) return;
    void tx.run(async (signer) => {
      await app.ensureSignedIn?.();
      const api = app.getClient().api;
      const pinned = await pinAssetMetadata(api, {
        ...values.license,
        name: values.name,
        description: values.description ?? "",
        imageUri: upload.uri!,
        externalUrl: values.external_url,
        ipType: "NFT",
        royalty: String(values.royalty),
        creator: address,
        templateTraits: tierTraits(preset.traitType, values.maxSupply, contract),
      });
      const intents = await tierIntents(api, {
        owner: address,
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
    });
  };

  const gateProps = { icon: Icon, iconClassName: preset.iconClass, title: t(preset.signedOut.title), description: t(preset.signedOut.description) };
  const busy = tx.phase !== "idle" || upload.uploading;

  if (isLoading) {
    return (
      <WalletRequired {...gateProps}>
        <PageContainer variant="narrow" className="space-y-8">
          <PageHeaderSkeleton />
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </PageContainer>
      </WalletRequired>
    );
  }

  if (!collection) {
    return (
      <WalletRequired {...gateProps}>
        <PageState icon={AlertCircle} description={t("Collection not found.")}>
          <Button asChild variant="soft" size="sm"><Link href={preset.back.href}>{t(preset.back.label)}</Link></Button>
        </PageState>
      </WalletRequired>
    );
  }

  if (!isOwner) {
    return (
      <WalletRequired {...gateProps}>
        <PageState icon={Icon} description={t(preset.notOwner.message)}>
          <Button asChild variant="soft" size="sm"><Link href={preset.notOwner.back.href}>{t(preset.notOwner.back.label)}</Link></Button>
        </PageState>
      </WalletRequired>
    );
  }

  return (
    <WalletRequired {...gateProps}>
      <TransactionDialog tx={tx} title={t(preset.dialog.title)} workingLabel={t(preset.dialog.workingLabel)} firstStepLabel={t(preset.dialog.firstStepLabel)}>
        <TransactionSuccess
          name={form.getValues("name")}
          image={upload.preview}
          title={t(preset.success.title)}
          description={t(preset.success.description)}
          actions={[{ href: collectionHref("STARKNET", contract), label: t("View collection") }, { label: t(preset.success.againLabel), onClick: handleAgain }]}
        >
          <RewardEarned actionType="launch_launchpad" />
        </TransactionSuccess>
      </TransactionDialog>

      <ClaimRouteShell
        icon={<Icon className="h-4 w-4 text-white" />}
        title={t(preset.shell.title)}
        subtitle={preset.shell.subtitle(collection.name ?? null, t)}
        aside={
          <MedialaneCollectionCard
            image={upload.preview}
            name={form.watch("name")}
            collection={collection.symbol || t(preset.cardFallbackSymbol)}
            creator={address ? `${address.slice(0, 6)}…${address.slice(-4)}` : undefined}
            creatorHref={address ? profileHref({ address }) : undefined}
          />
        }
      >
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit, () => { upload.confirm(preset.copy.imageRequired); })} className="space-y-5">
            <ImageUploadField upload={upload} label={t(preset.copy.imageHeading)} alt={t(preset.copy.imageAlt)} />

            <FormField control={form.control} name="name" render={({ field }) => (
              <FormItem>
                <FormLabel>{t(preset.copy.nameLabel)}</FormLabel>
                <FormControl><Input placeholder={t(preset.copy.namePlaceholder)} {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />

            <FormField control={form.control} name="description" render={({ field }) => (
              <FormItem>
                <FormLabel>{t("Description")} <span className="text-muted-foreground font-normal">{t("(optional)")}</span></FormLabel>
                <FormControl><Textarea placeholder={t(preset.copy.descriptionPlaceholder)} rows={3} {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />

            <FormField control={form.control} name="external_url" render={({ field }) => (
              <FormItem>
                <FormLabel>{t("Link")} <span className="text-muted-foreground font-normal">{t("(optional)")}</span></FormLabel>
                <FormControl><Input placeholder={t("https://yourwebsite.com")} {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />

            <CollapsibleSection open={licensingOpen} onOpenChange={setLicensingOpen} icon={<ShieldCheck className="h-4 w-4 text-primary" />} label={t("License terms")}>
              <FormField control={form.control} name="license" render={({ field }) => (
                <LicenseFields value={field.value} onChange={field.onChange} />
              )} />
            </CollapsibleSection>

            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="maxSupply" render={({ field }) => (
                <FormItem>
                  <FormLabel>{t(preset.copy.supplyLabel)}</FormLabel>
                  <FormControl><Input type="number" min="1" placeholder="100" {...field} /></FormControl>
                  <FormDescription>{t("They're added to your account.")}</FormDescription>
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
                  <FormDescription>{t("You can create and sell before this date.")}</FormDescription>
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

            <ActionButton solid big type="submit" disabled={busy} icon={<Icon className="h-4 w-4" />} className="w-full">              {t(preset.copy.submit)}            </ActionButton>
          </form>
        </Form>
      </ClaimRouteShell>
    </WalletRequired>
  );
}
