"use client";

import { useState, type MutableRefObject } from "react";
import { Layers } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../select.js";
import { CollapsibleSection } from "../collapsible-section.js";
import { IPTypeFields, type MetadataField } from "../ip-type-fields.js";
import { IP_TYPES, type IPType } from "../../data/ip.js";
import { useT } from "../../i18n/provider.js";

export function IpTypeSection({
  ipType, onIpTypeChange, fieldsRef, uploadDocument, existingDocument,
}: {
  ipType: IPType;
  onIpTypeChange: (type: IPType) => void;
  fieldsRef: MutableRefObject<MetadataField[]>;
  uploadDocument: (file: File) => Promise<string>;
  existingDocument: { uri: string; name: string } | null;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);

  return (
    <CollapsibleSection open={open} onOpenChange={setOpen} icon={<Layers className="h-4 w-4 text-primary" />} label={t("More details")}>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">{t("Content type")}</label>
              <Select value={ipType} onValueChange={(v) => onIpTypeChange(v as IPType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {IP_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <IPTypeFields
              ipType={ipType}
              onChange={(fields) => { fieldsRef.current = fields; }}
              uploadDocument={uploadDocument}
              existingDocument={existingDocument}
            />
    </CollapsibleSection>
  );
}
