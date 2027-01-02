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
import { IPTypeDetails, IPTypeLinks, type MetadataField } from "../ip-type-fields.js";
import { IpTypeOptions } from "../ip-type-options.js";
import { LicenseFields, RoyaltyInput } from "../license-fields.js";
import { useMedialaneApp } from "../medialane-app.js";
import { Select, SelectTrigger, SelectValue } from "../select.js";

interface AssetOptions {
  license: LicenseTerms;
  royalty: number;
  ipType: IPType;
}

/** What the NFT is, with the links or document that type carries. */
export function ContentTypeField({ onMetadataFieldsChange }: { onMetadataFieldsChange: (fields: MetadataField[]) => void }) {
  const t = useT();
  const app = useMedialaneApp();
  const { control, watch } = useFormContext<AssetOptions>();

  const uploadDocument = async (file: File) => {
    await app.ensureSignedIn?.();
    return (await uploadFileToIpfs(app.getClient().api, file, "document")).uri;
  };

  return (
    <div className="space-y-5">
      <FormField control={control} name="ipType" render={({ field }) => (
        <FormItem>
          <FormLabel>{t("Content type")}</FormLabel>
          <Select onValueChange={field.onChange} value={field.value}>
            <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
            <IpTypeOptions />
          </Select>
        </FormItem>
      )} />
      <IPTypeLinks ipType={watch("ipType")} onChange={onMetadataFieldsChange} uploadDocument={uploadDocument} />
    </div>
  );
}

/** The two closed sections of a new NFT: its license terms, and details for its content type. */
export function AssetOptionsFields({ onMetadataFieldsChange }: { onMetadataFieldsChange: (fields: MetadataField[]) => void }) {
  const t = useT();
  const { control, watch } = useFormContext<AssetOptions>();
  const [licenseOpen, setLicenseOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  return (
    <div className="space-y-3">
      <CollapsibleSection open={licenseOpen} onOpenChange={setLicenseOpen} tone="orange" icon={<ShieldCheck />} label={t("License terms")}>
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

      <CollapsibleSection open={detailsOpen} onOpenChange={setDetailsOpen} tone="rose" icon={<Layers />} label={t("More details")}>
        <IPTypeDetails ipType={watch("ipType")} onChange={onMetadataFieldsChange} />
      </CollapsibleSection>
    </div>
  );
}
