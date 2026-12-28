"use client";

import { useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { Layers, ShieldCheck, Sparkles } from "lucide-react";
import { ImageUploadField } from "../image-upload-field.js";
import type { FileUpload } from "../../utils/use-file-upload.js";
import { Button } from "../button.js";
import { Input } from "../input.js";
import { Textarea } from "../textarea.js";
import { CollapsibleSection } from "../collapsible-section.js";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "../form.js";
import { Select, SelectTrigger, SelectValue } from "../select.js";
import { FadeIn } from "../motion-primitives.js";
import { IPTypeFields, type MetadataField } from "../ip-type-fields.js";
import { LicenseFields, RoyaltyInput } from "../license-fields.js";
import type { IPType } from "../../data/ip.js";
import type { EditionMintValues } from "./edition-mint-schema.js";
import { IpTypeOptions } from "../ip-type-options.js";
import { useT } from "../../i18n/provider.js";

interface EditionMintFieldsProps {
  form: UseFormReturn<EditionMintValues>;
  upload: FileUpload;
  mintDisabled: boolean;
  metadataResetKey: number;
  onMetadataFieldsChange: (fields: MetadataField[]) => void;
  uploadDocument: (file: File) => Promise<string>;
}

export function EditionMintFields({
  form,
  upload,
  mintDisabled,
  metadataResetKey,
  onMetadataFieldsChange,
  uploadDocument,
}: EditionMintFieldsProps) {
  const t = useT();
  const [licensingOpen, setLicensingOpen] = useState(false);
  const [ipTypeOpen, setIpTypeOpen] = useState(false);

  return (
    <div className="space-y-5">
      <FadeIn delay={0.06}>
        <ImageUploadField
          upload={upload}
          label={t("Cover image")}
          alt={t("Cover image")}
        />
      </FadeIn>

      <FadeIn delay={0.08}>
        <FormField control={form.control} name="name" render={({ field }) => (
          <FormItem>
            <FormLabel>{t("Name")}</FormLabel>
            <FormControl><Input placeholder={t("The title of this digital asset")} {...field} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />
      </FadeIn>

      <FadeIn delay={0.1}>
        <FormField control={form.control} name="description" render={({ field }) => (
          <FormItem>
            <FormLabel>{t("Description")} <span className="text-muted-foreground font-normal">{t("(optional)")}</span></FormLabel>
            <FormControl>
              <Textarea placeholder={t("Tell the story behind this NFT")} rows={3} {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )} />
      </FadeIn>

      <FadeIn delay={0.12}>
        <FormField control={form.control} name="external_url" render={({ field }) => (
          <FormItem>
            <FormLabel>{t("Link")} <span className="text-muted-foreground font-normal">{t("(optional)")}</span></FormLabel>
            <FormControl><Input placeholder={t("https://yourwebsite.com")} {...field} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />
      </FadeIn>

      <FadeIn delay={0.14}>
        <FormField control={form.control} name="value" render={({ field }) => (
          <FormItem>
            <FormLabel>{t("Copies")}</FormLabel>
            <FormControl>
              <Input type="number" min={1} placeholder="1" className="max-w-[180px]" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )} />
      </FadeIn>

      <FadeIn delay={0.16}>
        <FormField control={form.control} name="recipient" render={({ field }) => (
          <FormItem>
            <FormLabel>{t("Send to")}</FormLabel>
            <FormControl>
              <Input placeholder={t("Wallet address")} {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )} />
      </FadeIn>

      <FadeIn delay={0.18}>
        <CollapsibleSection
          open={licensingOpen}
          onOpenChange={setLicensingOpen}
          icon={<ShieldCheck className="h-4 w-4 text-primary" />}
          label={t("License terms")}
        >
          <FormField control={form.control} name="license" render={({ field }) => (
            <LicenseFields value={field.value} onChange={field.onChange}
              advanced={
                <FormField control={form.control} name="royalty" render={({ field: royalty }) => (
                  <FormItem>
                    <FormLabel>{t("Royalty % (0–50)")}</FormLabel>
                    <FormControl><RoyaltyInput value={royalty.value} onChange={royalty.onChange} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              }
            />
          )} />
        </CollapsibleSection>
      </FadeIn>

      <FadeIn delay={0.2}>
        <CollapsibleSection
          open={ipTypeOpen}
          onOpenChange={setIpTypeOpen}
          icon={<Layers className="h-4 w-4 text-primary" />}
          label={t("More details")}
        >
                <FormField control={form.control} name="ipType" render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("Content type")}</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                      </FormControl>
                      <IpTypeOptions />
                    </Select>
                  </FormItem>
                )} />

                <IPTypeFields
                  key={metadataResetKey}
                  ipType={form.watch("ipType") as IPType}
                  onChange={onMetadataFieldsChange}
                  uploadDocument={uploadDocument}
                />
        </CollapsibleSection>
      </FadeIn>

      <FadeIn delay={0.22}>
        <Button
          type="submit"
          size="lg"
          className="w-full rounded-xl mt-2"
          disabled={mintDisabled}
        >
          <Sparkles className="h-4 w-4 mr-2" />
          {t("Create Limited Edition NFT")}
        </Button>
      </FadeIn>
    </div>
  );
}
