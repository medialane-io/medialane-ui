"use client";

import type { ReactNode } from "react";
import { cn } from "../../utils/cn.js";
import { useImageUrl } from "../../utils/use-image-url.js";

export interface PassportCoverProps {
  /** An IPFS or web address, or a local preview. */
  image: string | null | undefined;
  name: string;
  by?: ReactNode;
  /** Without the name, where it is written beside the cover. */
  bare?: boolean;
  className?: string;
}

/** A passport's cover: a small booklet with the organizer's artwork. */
export function PassportCover({ image, name, by, bare, className }: PassportCoverProps) {
  const url = useImageUrl()(image, { width: 640 });
  return (
    <div className={cn("ml-passport-cover", className)}>
      {url && <img src={url} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />}
      {!bare && (
        <>
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-navy/90 via-brand-navy/30 via-45% to-transparent to-70%" />
          <div className="absolute inset-x-0 bottom-0 pb-[9cqw] pl-[12cqw] pr-[8cqw]">
            <p className="line-clamp-4 text-balance break-words font-display text-[12.5cqw] font-bold leading-[1.02]">{name}</p>
            {by && <p className="mt-[2.5cqw] truncate text-[max(11px,6cqw)] text-white/80">{by}</p>}
          </div>
        </>
      )}
    </div>
  );
}
