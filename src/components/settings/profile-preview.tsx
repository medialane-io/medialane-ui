"use client";

import { ArrowUpRight } from "lucide-react";
import { profileHref } from "@medialane/sdk";
import Image from "../image.js";
import Link from "../link.js";
import { CreatorScoreInline } from "../creator-score-inline.js";
import { PROFILE_LINKS } from "../../data/profile-links.js";
import { profileIdentity } from "../../utils/profile-identity.js";
import { useImageUrl } from "../../utils/use-image-url.js";
import { useT } from "../../i18n/provider.js";

export interface ProfileForm {
  name: string;
  bio: string;
  avatarImage: string;
  websiteUrl: string;
  twitterUrl: string;
  discordUrl: string;
  telegramUrl: string;
}

export interface ProfilePreviewProps {
  form: ProfileForm;
  username?: string | null;
  walletAddress?: string | null;
  fallbackImage?: string | null;
}

export function ProfilePreview({ form, username, walletAddress, fallbackImage }: ProfilePreviewProps) {
  const t = useT();
  const { identity, name } = profileIdentity({ username, name: form.name, walletAddress });
  const image = useImageUrl()(form.avatarImage) || fallbackImage;
  const links = PROFILE_LINKS.filter(({ key }) => form[key]);

  return (
    <div className="rounded-[24px] border border-border/60 bg-card overflow-hidden">
      <div className="px-2.5 pt-2.5">
        <div className="relative aspect-square w-full overflow-hidden rounded-[16px] bg-muted ring-1 ring-black/10 dark:ring-white/10">
          {image && <Image src={image} alt="" fill unoptimized className="object-cover" />}
          <CreatorScoreInline address={walletAddress} className="absolute bottom-2 right-2" />
        </div>
      </div>

      <div className="px-5 pt-3 pb-5 space-y-3">
        <div className="min-w-0">
          <p className="truncate text-[18px] font-bold leading-snug text-foreground">{identity}</p>
          <p className="truncate text-2xs text-muted-foreground">{name || t("Add a name")}</p>
        </div>

        {form.bio && <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{form.bio}</p>}

        {links.length > 0 && (
          <div className="flex items-center gap-2">
            {links.map(({ key, label, icon: Icon }) => (
              <span key={key} title={t(label)} className="h-7 w-7 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                <Icon className="h-3.5 w-3.5" />
              </span>
            ))}
          </div>
        )}

        {username && (
          <Link href={profileHref({ username })} className="inline-flex items-center gap-1 text-2xs font-medium text-primary hover:underline">
            {t("View profile")}
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        )}
      </div>
    </div>
  );
}
