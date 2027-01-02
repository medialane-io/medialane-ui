"use client";

import { useState } from "react";
import { ImagePlus, Layers } from "lucide-react";
import { FileInput } from "../../file-input.js";
import { Input } from "../../input.js";
import { Textarea } from "../../textarea.js";
import { DropPanel, type PanelProps } from "./drop-panel.js";
import { Field, FieldError } from "./drop-fields.js";
import { assetImage, type DropDraft } from "../../../utils/drop/draft.js";
import { previewUrl } from "../../../utils/drop/preview.js";
import { cn } from "../../../utils/cn.js";
import { acceptFor, uploadError } from "../../../utils/upload-limits.js";
import { FIELD_LIMITS } from "../../../utils/field-limits.js";
import { useT } from "../../../i18n/provider.js";
import type { Phrase } from "../../../i18n/translate.js";

const PILL = "inline-flex h-10 items-center rounded-xl bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted";

export function coverFile(draft: DropDraft): File | null {
  const first = draft.assets[0];
  return draft.collection.cover ?? (first ? assetImage(first) : null);
}

export function CollectionPanel({ draft, setDraft, errors, open, onToggle }: PanelProps) {
  const t = useT();
  const [coverError, setCoverError] = useState<Phrase | null>(null);
  const collection = draft.collection;
  const set = (patch: Partial<DropDraft["collection"]>) => setDraft({ collection: { ...collection, ...patch } });
  const cover = coverFile(draft);
  const name = collection.name.trim();

  return (
    <DropPanel
      icon={<Layers />}
      title={t("Collection")}
      open={open}
      onToggle={onToggle}
      error={errors.collection.name ?? errors.collection.externalUrl}
      summary={
        <span className="flex items-center gap-2.5">
          {cover && <img src={previewUrl(cover)} alt="" className="h-6 w-6 rounded-md object-cover" />}
          <span className="truncate">{name || t("Name the collection")}</span>
        </span>
      }
    >
      <Field label={t("Name")} htmlFor="drop-name">
        <Input id="drop-name" value={collection.name} maxLength={FIELD_LIMITS.name} placeholder={t("Collection name")}
          onChange={(e) => set({ name: e.target.value })} />
        <FieldError message={errors.collection.name} />
      </Field>
      <Field label={<>{t("Description")} <span className="text-muted-foreground font-normal">{t("(optional)")}</span></>} htmlFor="drop-description">
        <Textarea id="drop-description" value={collection.description} maxLength={FIELD_LIMITS.description} rows={4}
          placeholder={t("The story behind the collection…")}
          onChange={(e) => set({ description: e.target.value })} />
      </Field>
      <Field label={<>{t("Cover image")} <span className="text-muted-foreground font-normal">{t("(optional)")}</span></>}>
        <div className="relative">
          <label className={cn(
            "relative flex w-full cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl bg-muted transition-colors focus-within:ring-2 focus-within:ring-ring",
            cover ? "aspect-square sm:aspect-[4/3]" : "h-56 border-[1.5px] border-dashed border-input hover:border-ring",
          )}>
            {cover
              ? <img src={previewUrl(cover)} alt={t("Cover image")} className="h-full w-full object-cover" />
              : <><ImagePlus className="h-8 w-8" /><span className="text-base font-semibold">{t("Upload image")}</span></>}
            {cover && <span className={cn(PILL, "absolute bottom-3 right-3")}>{t("Change")}</span>}
            <FileInput data-testid="cover-input" accept={acceptFor("image")}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const problem = uploadError(file);
                setCoverError(problem);
                if (!problem) set({ cover: file });
              }} />
          </label>
          {collection.cover && (
            <button type="button" className={cn(PILL, "absolute bottom-3 left-3")} onClick={() => set({ cover: null })}>{t("Use the first NFT")}</button>
          )}
        </div>
        <FieldError message={coverError} />
      </Field>
      <Field label={<>{t("Link")} <span className="text-muted-foreground font-normal">{t("(optional)")}</span></>} htmlFor="drop-link">
        <Input id="drop-link" type="url" inputMode="url" value={collection.externalUrl} placeholder={t("https://…")}
          onChange={(e) => set({ externalUrl: e.target.value.trim() })} />
        <FieldError message={errors.collection.externalUrl} />
      </Field>
    </DropPanel>
  );
}
