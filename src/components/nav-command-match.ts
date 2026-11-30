import { defaultFilter } from "cmdk";
import type { NavCommand, NavCommandGroup } from "./nav-command-menu.js";

const RELEVANCE_FLOOR = 0.2;

export function relevanceFilter(value: string, search: string, keywords?: string[]): number {
  const score = defaultFilter(value, search, keywords);
  return score >= RELEVANCE_FLOOR ? score : 0;
}

export function commandValue(item: NavCommand, translate: (text: string) => string) {
  return [translate(item.label), item.label, ...(item.keywords ?? [])].join(" ");
}

export function matchCommands(commands: NavCommandGroup[], query: string, translate: (text: string) => string = (text) => text): NavCommand[] {
  const q = query.trim();
  if (!q) return [];
  return commands
    .flatMap((group) => group.items)
    .map((item) => ({ item, score: relevanceFilter(commandValue(item, translate), q) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ item }) => item);
}
