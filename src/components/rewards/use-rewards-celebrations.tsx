"use client";

import { useEffect, useRef, useState } from "react";

interface RewardsSnapshot {
  currentLevel: number;
}

function storageKey(address: string) {
  return `ml:rewards-seen:${address.toLowerCase()}`;
}

function readSeenLevel(address: string): number | null {
  try {
    const raw = localStorage.getItem(storageKey(address));
    if (!raw) return null;
    const level = (JSON.parse(raw) as { level?: unknown }).level;
    return typeof level === "number" ? level : null;
  } catch {
    return null;
  }
}

function writeSeenLevel(address: string, level: number) {
  try {
    localStorage.setItem(storageKey(address), JSON.stringify({ level }));
  } catch {

  }
}

export function useRewardsCelebrations(
  address: string | null | undefined,
  rewards: RewardsSnapshot | null | undefined
): { leveledUpTo: number | null; dismiss: () => void } {
  const [leveledUpTo, setLeveledUpTo] = useState<number | null>(null);
  const lastAddress = useRef<string | null>(null);

  useEffect(() => {
    if (!address || !rewards) return;

    const seen = readSeenLevel(address);
    if (seen === null || lastAddress.current !== address) {
      writeSeenLevel(address, rewards.currentLevel);
      lastAddress.current = address;
      return;
    }

    if (rewards.currentLevel > seen) {
      writeSeenLevel(address, rewards.currentLevel);
      setLeveledUpTo(rewards.currentLevel);
    }
  }, [address, rewards]);

  return { leveledUpTo, dismiss: () => setLeveledUpTo(null) };
}
