"use client";

import { useRef, type ReactNode } from "react";
import { AlertCircle, ImagePlus, Loader2, RotateCw } from "lucide-react";
import Image from "./image.js";
import { FileInput } from "./file-input.js";
import { acceptFor } from "../utils/upload-limits.js";
import { cn } from "../utils/cn.js";
import type { FileUpload } from "../utils/use-file-upload.js";
import { useT } from "../i18n/provider.js";

export interface ImageUploadFieldProps {
  upload: FileUpload;
  label?: ReactNode;
  ariaLabel?: string;
  alt?: string;
  optional?: boolean;
  hint?: ReactNode;
  buttonLabel?: string;
  round?: boolean;
  currentImage?: string | null;
}

export function ImageUploadField({ upload, label, ariaLabel, alt = "", optional, hint, buttonLabel, round, currentImage }: ImageUploadFieldProps) {
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const { status, error, uploading } = upload;
  const failed = status === "failed" || !!error;
  const shown = upload.file ? upload.preview : currentImage;
  const hasImage = !!upload.file || !!currentImage;
  const name = typeof label === "string" ? label : ariaLabel ?? t("Upload image");
  const open = () => inputRef.current?.click();

  const pill = "h-10 rounded-xl bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted disabled:opacity-50";

  return (
    <div
      ref={upload.fieldRef}
      role="group"
      aria-label={name}
      tabIndex={-1}
      data-status={status}
      className="space-y-2.5 outline-none"
    >
      {label ? (
        <p className="text-base font-semibold leading-snug">
          {label}
          {optional ? <span className="text-muted-foreground font-normal"> {t("(optional)")}</span> : null}
        </p>
      ) : null}

      <FileInput
        ref={inputRef}
        accept={acceptFor("image")}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload.select(file);
        }}
      />

      <div className={cn("relative", round && "flex flex-wrap items-center gap-4")}>
        <button
          type="button"
          onClick={open}
          disabled={uploading}
          aria-label={name}
          className={cn(
            "relative flex flex-col items-center justify-center gap-3 overflow-hidden bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            round ? "h-32 w-32 shrink-0 rounded-full" : "w-full rounded-2xl",
            !round && (shown ? "aspect-square sm:aspect-[4/3]" : "h-56"),
            failed ? "border-2 border-destructive" : !shown && "border-[1.5px] border-dashed border-input hover:border-ring",
          )}
        >
          {shown ? (
            <Image src={shown} alt={alt} fill unoptimized className={cn("object-cover", failed && "opacity-30")} />
          ) : failed ? null : (
            <>
              <ImagePlus className="h-8 w-8" />
              {round ? null : <span className="text-base font-semibold">{buttonLabel ?? t("Upload image")}</span>}
            </>
          )}
          {uploading ? (
            <span className="absolute inset-0 flex items-center justify-center gap-2 bg-background/80 text-sm font-semibold">
              <Loader2 className="h-5 w-5 animate-spin" />
              {round ? null : t("Uploading…")}
            </span>
          ) : null}
          {failed ? <AlertCircle className="relative h-8 w-8 text-destructive" /> : null}
        </button>

        {hasImage || upload.canRetry || round ? (
          <div className={cn("flex flex-wrap gap-2", !round && "absolute bottom-3 right-3 justify-end")}>
            {upload.canRetry ? (
              <button type="button" className={cn(pill, "inline-flex items-center gap-1.5", round && "bg-muted")} onClick={() => void upload.retry()}>
                <RotateCw className="h-4 w-4" />
                {t("Retry")}
              </button>
            ) : null}
            {hasImage || round ? (
              <button type="button" className={cn(pill, round && "bg-muted")} disabled={uploading} onClick={open}>
                {hasImage ? t("Change") : buttonLabel ?? t("Upload image")}
              </button>
            ) : null}
            {hasImage ? (
              <button type="button" className={cn(pill, round && "bg-muted")} onClick={upload.clear}>
                {t("Remove")}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="text-sm text-destructive">{error}</p>
      ) : status === "uploaded" ? (
        <p className="text-sm text-muted-foreground">{t("✓ Uploaded")}</p>
      ) : null}
      {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
