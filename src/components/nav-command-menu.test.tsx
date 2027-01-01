import { expect, test, mock } from "bun:test";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import type { MedialaneClient } from "@medialane/sdk/starknet";
import { Home, Search } from "lucide-react";
import type { MedialaneApp } from "./medialane-app.js";
import type { NavCommandGroup } from "./nav-command-menu.js";

const pushed: string[] = [];
mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/", useRouter: () => ({ push: (href: string) => pushed.push(href) }) }));

const { NavCommandMenu, useNavCommandMenu } = await import("./nav-command-menu.js");
const { matchCommands } = await import("./nav-command-match.js");
const { MedialaneAppProvider } = await import("./medialane-app.js");

const commands = [
  { items: [{ id: "home", label: "Medialane", icon: Home, href: "/", keywords: ["home"] }] },
  { heading: "Navigate", items: [{ id: "search", label: "Search", icon: Search, href: "/search", keywords: ["find"] }] },
];

test("matchCommands matches labels and keywords and drops the rest", () => {
  expect(matchCommands(commands, "home").map((c) => c.id)).toEqual(["home"]);
  expect(matchCommands(commands, "find").map((c) => c.id)).toEqual(["search"]);
  expect(matchCommands(commands, "zzzz")).toEqual([]);
  expect(matchCommands(commands, "  ")).toEqual([]);
});

test("matchCommands puts the closest match first", () => {
  const ranked = [
    { items: [
      { id: "my-collections", label: "My Collections", icon: Home, href: "/portfolio/collections" },
      { id: "collections", label: "Collections", icon: Home, href: "/collections" },
    ] },
  ];
  expect(matchCommands(ranked, "collections")[0]?.id).toBe("collections");
});

const searches: unknown[][] = [];
const client = {
  api: {
    search: async (...args: unknown[]) => {
      searches.push(args);
      return {
        data: {
          creators: [{ walletAddress: "0xw1", username: "drummer", name: "Drum Kit", bio: null, avatarImage: null }],
          collections: [{ contractAddress: "0xc1", name: "Drum Loops", image: null, totalSupply: null, floorPrice: null, holderCount: null }],
          tokens: [{ contractAddress: "0xc1", tokenId: "7", name: "Drum Loop 7", image: null, owner: "0xw1", metadataStatus: "FETCHED" }],
        },
        query: args[0],
      };
    },
  },
} as unknown as MedialaneClient;
const app = { getClient: () => client, getSigner: () => { throw new Error("unused"); }, walletAddress: null, onRequireWallet: () => {} } as MedialaneApp;

function Opener() {
  const { open } = useNavCommandMenu();
  return <button onClick={open}>open</button>;
}

async function openMenu(search: boolean, list: NavCommandGroup[] = commands) {
  const view = render(
    <MedialaneAppProvider value={app}>
      <Opener />
      <NavCommandMenu commands={list} search={search} />
    </MedialaneAppProvider>
  );
  act(() => { fireEvent.click(view.getByText("open")); });
  const input = await waitFor(() => view.getByPlaceholderText("Navigate and search Medialane"));
  return { view, input };
}

test("search shows creators, collections and assets and opens the selected one", async () => {
  pushed.length = 0;
  searches.length = 0;
  const { view, input } = await openMenu(true);
  fireEvent.change(input, { target: { value: "drum" } });

  await waitFor(() => expect(view.getByText("Drum Loop 7")).toBeTruthy());
  expect(view.getByText("@drummer")).toBeTruthy();
  expect(view.getByText("Drum Loops")).toBeTruthy();
  expect(view.getByText('All results for "drum"')).toBeTruthy();
  expect(searches).toEqual([["drum", 4]]);

  fireEvent.click(view.getByText("@drummer"));
  expect(pushed).toEqual(["/creator/drummer"]);
  view.unmount();
});

test("all results encodes the query", async () => {
  pushed.length = 0;
  const { view, input } = await openMenu(true);
  fireEvent.change(input, { target: { value: "#1 a" } });
  await waitFor(() => expect(view.getByText('All results for "#1 a"')).toBeTruthy());
  fireEvent.click(view.getByText('All results for "#1 a"'));
  expect(pushed).toEqual(["/search?q=%231%20a"]);
  view.unmount();
});

test("without search the menu only filters commands", async () => {
  searches.length = 0;
  const { view, input } = await openMenu(false);
  fireEvent.change(input, { target: { value: "find" } });

  await waitFor(() => expect(!!view.queryByText("Medialane")).toBe(false));
  expect(view.getByText("Search")).toBeTruthy();
  await new Promise((r) => setTimeout(r, 300));
  expect(view.queryByText(/All results/)).toBeNull();
  expect(searches).toEqual([]);
  view.unmount();
});

test("an entry with an image shows it in place of its icon; the rest keep their icons", async () => {
  const branded = [
    { items: [{ id: "home", label: "Medialane", icon: Home, iconSrc: "/icon.png", href: "/" }] },
    { heading: "Navigate", items: [{ id: "search", label: "Search", icon: Search, href: "/search" }] },
  ];
  const { view } = await openMenu(false, branded);
  const row = (label: string) => view.getByText(label).closest('[cmdk-item]') as HTMLElement;
  expect(row("Medialane").firstElementChild?.getAttribute("src")).toBe("/icon.png");
  expect(row("Search").querySelector("img")).toBeNull();
  expect(row("Search").firstElementChild?.querySelector("svg")).toBeTruthy();
  view.unmount();
});

test("command icons sit on brand-blue tiles in the logo's shape, and the logo itself is not cropped", async () => {
  const branded = [
    { items: [{ id: "home", label: "Medialane", icon: Home, iconSrc: "/icon.png", href: "/" }] },
    { heading: "Navigate", items: [{ id: "search", label: "Search", icon: Search, href: "/search" }] },
  ];
  const { view } = await openMenu(false, branded);
  const row = (label: string) => view.getByText(label).closest('[cmdk-item]') as HTMLElement;
  const tile = row("Search").firstElementChild!;
  expect(tile.className).toContain("bg-primary");
  expect(tile.className).toContain("rounded-[30%]");
  expect(row("Medialane").firstElementChild?.className).not.toMatch(/rounded/);
  view.unmount();
});

test("matchCommands matches the translated label as well as the English one", () => {
  const translate = (text: string) => (text === "Search" ? "Pesquisar" : text);
  expect(matchCommands(commands, "pesq", translate).map((c) => c.id)).toEqual(["search"]);
  expect(matchCommands(commands, "search", translate).map((c) => c.id)).toEqual(["search"]);
});

test("⌘K opens the command menu on the first press", async () => {
  const view = render(
    <MedialaneAppProvider value={app}>
      <NavCommandMenu commands={commands} />
    </MedialaneAppProvider>
  );
  act(() => { fireEvent.keyDown(document, { key: "k", metaKey: true }); });
  expect(await view.findByPlaceholderText("Navigate and search Medialane")).toBeTruthy();
  view.unmount();
});

test("the menu module loads its dialog, search and animations only when opened", async () => {
  const src = await Bun.file(new URL("./nav-command-menu.tsx", import.meta.url)).text();
  expect(src).not.toMatch(/from "cmdk"/);
  expect(src).not.toMatch(/from "framer-motion"/);
});

test("the shortcut does nothing while a dialog is open, and works again once it closes", async () => {
  const { Dialog, DialogContent, DialogTitle } = await import("./dialog.js");
  const both = (dialog: boolean) => (
    <>
      <NavCommandMenu commands={[]} />
      <Dialog open={dialog}><DialogContent aria-describedby={undefined}><DialogTitle>Buy</DialogTitle></DialogContent></Dialog>
    </>
  );
  const view = render(both(true));
  await act(async () => { fireEvent.keyDown(document, { key: "k", metaKey: true }); });
  expect(!!view.queryByPlaceholderText("Navigate and search Medialane")).toBe(false);
  view.rerender(both(false));
  await act(async () => { fireEvent.keyDown(document, { key: "k", metaKey: true }); });
  expect(!!(await view.findByPlaceholderText("Navigate and search Medialane"))).toBe(true);
});
