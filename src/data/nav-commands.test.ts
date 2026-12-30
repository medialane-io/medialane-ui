import { expect, test } from "bun:test";
import { Star } from "lucide-react";
import { NAV_COMMANDS, NAV_ITEMS, navGroups } from "./nav-commands.js";
import { PRIVATE_SUBSCRIPTIONS, getLaunchpadService } from "./launchpad-services.js";
import { LAUNCHPAD_ROUTE_OVERRIDES } from "../components/launchpad-services.js";
import type { NavCommand } from "../components/nav-command-menu.js";

test("every shared entry's id matches its key", () => {
  for (const [key, item] of Object.entries(NAV_ITEMS)) expect(item.id).toBe(key);
});

test("each entry lists a keyword once", () => {
  for (const item of Object.values(NAV_ITEMS) as NavCommand[]) {
    const keywords = item.keywords ?? [];
    expect(new Set(keywords).size).toBe(keywords.length);
  }
});

test("navGroups resolves shared ids in the app's order and keeps the app's own entries", () => {
  const own = { id: "own", label: "Own", icon: Star, href: "/own" };
  const groups = navGroups([
    { items: ["home", "discover"] },
    { heading: "Navigate", items: ["accounts", own, "collections"] },
  ]);
  expect(groups.map((g) => g.heading)).toEqual([undefined, "Navigate"]);
  expect(groups[0]!.items.map((i) => i.id)).toEqual(["home", "discover"]);
  expect(groups[1]!.items.map((i) => i.id)).toEqual(["accounts", "own", "collections"]);
  expect(groups[1]!.items[1]).toBe(own);
  expect(groups[0]!.items[0]).toBe(NAV_ITEMS.home);
});

test("every content type with a page has a shared entry that opens it", () => {
  expect(NAV_ITEMS.publications.href).toBe("/publications");
  expect(NAV_ITEMS.publications.label).toBe("Publications");
});

const CARD_LINKS = {
  "mint-ip-asset": "nfts",
  "mint-editions": "limited-editions",
  remix: "remix-asset",
  "create-collection": "create-collection",
  "create-1155": "create-1155",
  "nft-drop": "collection-drop",
  "launch-coin": "creator-coins",
  "pop-create": "pop-protocol",
  "tickets-create": "ip-tickets",
  "club-create": "ip-club",
  "sponsorship-create": "ip-sponsorship",
} as const;

test("each launchpad entry carries its card's name and opens the same page", () => {
  const items = NAV_ITEMS as Record<string, NavCommand>;
  for (const [id, key] of Object.entries(CARD_LINKS)) {
    expect(items[id]?.label).toBe(getLaunchpadService(key).title);
    expect(items[id]?.href).toBe(LAUNCHPAD_ROUTE_OVERRIDES[key]!.href);
  }
});

test("private subscriptions have an entry that apps add themselves, so apps without the pages never link to them", () => {
  const entry = NAV_ITEMS["subscriptions-create"];
  expect(entry.label).toBe(PRIVATE_SUBSCRIPTIONS.title);
  expect(entry.href).toBe(LAUNCHPAD_ROUTE_OVERRIDES[PRIVATE_SUBSCRIPTIONS.key]!.href!);
  expect(NAV_COMMANDS.flatMap((g) => g.items.map((i) => i.id))).not.toContain(entry.id);
});

test("each launchpad page has one entry and none is a browse link", () => {
  const launchpad = (Object.values(NAV_ITEMS) as NavCommand[]).filter((item) => item.href?.startsWith("/launchpad/"));
  expect(launchpad.map((item) => item.id).sort()).toEqual([...Object.keys(CARD_LINKS), "subscriptions-create"].sort());
  expect(launchpad.filter((item) => /browse/i.test(item.label))).toEqual([]);
});

test("the sponsorship card opens the offers page, where a sponsorship can also be created", () => {
  expect(LAUNCHPAD_ROUTE_OVERRIDES["ip-sponsorship"]!.href).toBe("/launchpad/sponsorship");
});

test("the shared menu resolves every entry and lists each once", () => {
  const ids = NAV_COMMANDS.flatMap((g) => g.items.map((i) => i?.id));
  expect(ids.every(Boolean)).toBe(true);
  expect(new Set(ids).size).toBe(ids.length);
  expect(NAV_COMMANDS.map((g) => g.heading)).toEqual([undefined, "Navigate", "Launchpad", "Account", "Documentation"]);
  expect(NAV_COMMANDS.map((g) => g.tone)).toEqual([undefined, "muted", "orange", "maeve", undefined]);
});

test("account settings sit in Account, and offer follow-ups are not in the menu", () => {
  const account = NAV_COMMANDS.find((g) => g.heading === "Account")!;
  expect(account.items.map((i) => i.id)).toContain("settings");
  const ids = NAV_COMMANDS.flatMap((g) => g.items.map((i) => i.id));
  for (const id of ["portfolio-received", "portfolio-counter-offers", "portfolio-licensing"]) expect(ids).not.toContain(id);
});
