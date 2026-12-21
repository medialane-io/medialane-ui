"use client";

import Link from "./link.js";
import { LevelBadge } from "./rewards/level-badge.js";
import { useRewards } from "../utils/use-rewards.js";

export interface CreatorScoreInlineProps {
  address: string | null | undefined;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function CreatorScoreInline({ address, size = "sm", className }: CreatorScoreInlineProps) {
  const { data } = useRewards(address);
  if (!data || data.totalXp <= 0) return null;

  return (
    <div className={className}>
      <Link href="/rewards" className="inline-flex active:opacity-80">
        <LevelBadge level={data.currentLevel} name={data.currentLevelName} badgeColor={data.badgeColor} size={size} />
      </Link>
    </div>
  );
}
