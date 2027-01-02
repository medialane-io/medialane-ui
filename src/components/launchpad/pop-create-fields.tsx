"use client";

import type { ElementType } from "react";
import {
  Award,
  BookOpen,
  Code2,
  Mic2,
  Star,
  Users,
  Wrench,
  Zap,
} from "lucide-react";
import { ImageUploadField } from "../image-upload-field.js";
import type { FileUpload } from "../../utils/use-file-upload.js";
import { ActionButton } from "../action-button.js";
import { DetailsFields } from "../details-fields.js";
import { Input } from "../input.js";
import { FormControl, FormField, FormItem, FormMessage } from "../form.js";
import { cn } from "../../utils/cn.js";
import { choiceClass } from "../../utils/field-styles.js";
import type { PopCreateForm } from "./pop-create-schema.js";
import { useT } from "../../i18n/provider.js";
import { msg } from "../../i18n/translate.js";

export type PopEventType = "Conference" | "Bootcamp" | "Workshop" | "Hackathon" | "Meetup" | "Course" | "Other";

export const EVENT_TYPES: { value: PopEventType; label: string; icon: ElementType; description: string }[] = [
  { value: "Conference", label: msg("Conference"), icon: Mic2, description: msg("Talks & panels") },
  { value: "Bootcamp", label: msg("Bootcamp"), icon: Code2, description: msg("Intensive training") },
  { value: "Workshop", label: msg("Workshop"), icon: Wrench, description: msg("Hands-on learning") },
  { value: "Hackathon", label: msg("Hackathon"), icon: Zap, description: msg("Build & compete") },
  { value: "Meetup", label: msg("Meetup"), icon: Users, description: msg("Community gathering") },
  { value: "Course", label: msg("Course"), icon: BookOpen, description: msg("Structured learning") },
  { value: "Other", label: msg("Other"), icon: Star, description: msg("Something unique") },
];

interface PopCreateFieldsProps {
  form: PopCreateForm;
  eventType: PopEventType;
  isPublic: boolean;
  upload: FileUpload;
  busy: boolean;
  onSetEventType: (value: PopEventType) => void;
  onSetPublic: (value: boolean) => void;
}

export function PopCreateFields({
  form,
  eventType,
  isPublic,
  upload,
  busy,
  onSetEventType,
  onSetPublic,
}: PopCreateFieldsProps) {
  const t = useT();
  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <p className="text-base font-semibold">{t("What kind of event is this?")}</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {EVENT_TYPES.map(({ value, label, icon: Icon }) => {
            const selected = eventType === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => onSetEventType(value)}
                aria-pressed={selected}
                className={choiceClass(selected, "min-h-[76px] flex-col")}
              >
                <Icon className={cn("h-5 w-5", selected && "text-ring")} />
                <span className="text-xs leading-tight sm:text-sm">{t(label)}</span>
              </button>
            );
          })}
        </div>
        <p className="text-sm text-muted-foreground">
          {t(EVENT_TYPES.find((event) => event.value === eventType)?.description ?? "")}
        </p>
        <p className="text-sm text-muted-foreground">
          {t("Labels the certificate collection.")}
        </p>
      </div>

      <DetailsFields
        namePlaceholder={t("Starknet Hackathon 2026")}
        descriptionPlaceholder={t("What this certificate recognizes")}
        symbol={{ placeholder: t("SKHACK"), hint: t("A short name shown in wallets.") }}
      >
        <ImageUploadField
          upload={upload}
          label={t("Cover image")}
          alt={t("Certificate")}
          optional
          buttonLabel={t("Upload image")}
        />
      </DetailsFields>

      <div className="space-y-2.5">
        <p className="text-base font-semibold">{t("Claims close")}</p>
        <div className="flex gap-2 items-center">
          <FormField
            control={form.control}
            name="claimEndDate"
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="claimEndTime"
            render={({ field }) => (
              <FormItem className="w-36">
                <FormControl>
                  <Input type="time" {...field} />
                </FormControl>
              </FormItem>
            )}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-2xl border-[1.5px] border-border p-4">
        <div className="space-y-0.5">
          <p className="text-base font-semibold">{t("Event visibility")}</p>
          <p className="text-sm text-muted-foreground">
            {isPublic ? t("Listed publicly on the POP launchpad") : t("Only accessible via direct link")}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isPublic}
          onClick={() => onSetPublic(!isPublic)}
          className={cn(
            "relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            isPublic ? "bg-ring" : "bg-input"
          )}
        >
          <span
            className={cn(
              "pointer-events-none block h-5 w-5 rounded-full bg-white transition-transform",
              isPublic ? "translate-x-5" : "translate-x-0"
            )}
          />
        </button>
      </div>

      <ActionButton ring big type="submit" disabled={busy} icon={<Award className="h-4 w-4" />} className="w-full">
        {t("Create event")}
      </ActionButton>
    </div>
  );
}
