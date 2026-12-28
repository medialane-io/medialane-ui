"use client";

import { useState } from "react";
import { useFormContext } from "react-hook-form";
import { Layers, ShieldCheck } from "lucide-react";
import { uploadFileToIpfs } from "../../utils/ipfs-upload.js";
import type { LicenseTerms } from "../../utils/license-terms.js";
import type { IPType } from "../../data/ip.js";
import { useT } from "../../i18n/provider.js";
import { CollapsibleSection } from "../collapsible-section.js";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "../form.js";
import { IPTypeFields, type MetadataField } from "../ip-type-fields.js";
import { IpTypeOptions } from "../ip-type-options.js";
import { LicenseFields, RoyaltyInput } from "../license-fields.js";
import { useMedialaneApp } from "../medialane-app.js";
import { Select, SelectTrigger, SelectValue } from "../select.js";

interface AssetOptions {
  license: LicenseTerms;
  royalty: number;
  ipType: IPType;
}

/** The two closed sections of a new NFT: its license terms, and details for its content type. */
export function AssetOptionsFields({ onMetadataFieldsChange }: { onMetadataFieldsChange: (fields: MetadataField[]) => void }) {
  const t = useT();
  const app = useMedialaneApp();
  const { control, watch } = useFormContext<AssetOptions>();
  const [licenseOpen, setLicenseOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const uploadDocument = async (file: File) => {
    await app.ensureSignedIn?.();
    return (await uploadFileToIpfs(app.getClient().api, file, "document")).uri;
  };

  return (
    <>
      <CollapsibleSection open={licenseOpen} onOpenChange={setLicenseOpen} icon={<ShieldCheck className="h-4 w-4 text-primary" />} label={t("License terms")}>
        <FormField control={control} name="license" render={({ field }) => (
          <LicenseFields
            value={field.value}
            onChange={field.onChange}
            advanced={
              <FormField control={control} name="royalty" render={({ field: royalty }) => (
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

      <CollapsibleSection open={detailsOpen} onOpenChange={setDetailsOpen} icon={<Layers className="h-4 w-4 text-primary" />} label={t("More details")}>
        <FormField control={control} name="ipType" render={({ field }) => (
          <FormItem>
            <FormLabel>{t("Content type")}</FormLabel>
            <Select onValueChange={field.onChange} value={field.value}>
              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
              <IpTypeOptions />
            </Select>
          </FormItem>
        )} />
        <IPTypeFields ipType={watch("ipType")} onChange={onMetadataFieldsChange} uploadDocument={uploadDocument} />
      </CollapsibleSection>
    </>
  );
}
