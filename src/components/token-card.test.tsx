import { afterEach, expect, test, mock } from "bun:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ApiToken } from "@medialane/sdk";

mock.module("next/image", () => ({ default: ({ alt }: { alt?: string }) => <span data-alt={alt} /> }));

const { TokenCard } = await import("./token-card.js");

afterEach(() => cleanup());

const token = (listed: boolean) => ({
  chain: "STARKNET", contractAddress: "0xc1", tokenId: "7", owner: "0xo", standard: "ERC721", metadata: { name: "Loop", image: null },
  activeOrders: listed ? [{ orderHash: "o1", offer: { itemType: "ERC721" }, price: { formatted: "1", currency: "STRK" } }] : [],
}) as unknown as ApiToken;

test("a visitor's card without handlers shows View instead of dead Buy or Offer buttons", () => {
  for (const listed of [false, true]) {
    const html = renderToStaticMarkup(<TokenCard token={token(listed)} />);
    expect(html).not.toContain(">Offer<");
    expect(html).not.toContain(">Buy<");
    expect(html).toContain("View");
  }
});

test("a visitor's card shows Offer and Buy when the app handles them", () => {
  expect(renderToStaticMarkup(<TokenCard token={token(false)} onOffer={() => {}} />)).toContain("Offer");
  expect(renderToStaticMarkup(<TokenCard token={token(true)} onBuy={() => {}} />)).toContain("Buy");
});

const views = (html: string) => (html.match(/View<\/a>/g) ?? []).length;

test("View shows only when the card has no Buy, Offer or Sell button", () => {
  expect(views(renderToStaticMarkup(<TokenCard token={token(false)} />))).toBe(1);
  expect(views(renderToStaticMarkup(<TokenCard token={token(true)} />))).toBe(1);
  expect(views(renderToStaticMarkup(<TokenCard token={token(true)} isOwner />))).toBe(1);
  expect(views(renderToStaticMarkup(<TokenCard token={token(false)} onOffer={() => {}} />))).toBe(0);
  expect(views(renderToStaticMarkup(<TokenCard token={token(true)} onBuy={() => {}} />))).toBe(0);
  expect(views(renderToStaticMarkup(<TokenCard token={token(false)} isOwner onList={() => {}} />))).toBe(1);
});

function openMenu(node: React.ReactElement) {
  cleanup();
  render(node);
  const trigger = screen.getByLabelText("More actions");
  fireEvent.pointerDown(trigger, { button: 0, pointerType: "mouse" });
}

test("an owner of an ERC721 asset can open the permanent archive action from the menu", async () => {
  const archived: string[] = [];
  openMenu(<TokenCard token={token(false)} isOwner onArchive={(t) => archived.push(t.tokenId)} />);
  const item = await screen.findByText("Permanent archive");
  fireEvent.click(item);
  expect(archived).toEqual(["7"]);
});

test("the archive action is not offered on editions, to visitors, or without a handler", async () => {
  const edition = { ...token(false), standard: "ERC1155" } as ApiToken;
  for (const node of [
    <TokenCard token={edition} isOwner onArchive={() => {}} />,
    <TokenCard token={token(false)} onArchive={() => {}} />,
    <TokenCard token={token(false)} isOwner />,
  ]) {
    openMenu(node);
    await screen.findByText("View asset");
    expect(screen.queryByText("Permanent archive")).toBeNull();
  }
});

test("an archived token is labelled and offers no actions to its owner or to visitors", async () => {
  const archivedToken = { ...token(false), isArchived: true } as ApiToken;
  const owner = renderToStaticMarkup(<TokenCard token={archivedToken} isOwner onList={() => {}} onTransfer={() => {}} onArchive={() => {}} />);
  expect(owner).toContain("Archived");
  expect(owner).not.toContain(">Sell<");
  const visitor = renderToStaticMarkup(<TokenCard token={archivedToken} onOffer={() => {}} onBuy={() => {}} />);
  expect(visitor).toContain("Archived");
  expect(visitor).not.toContain(">Offer<");
  expect(views(owner)).toBe(1);

  openMenu(<TokenCard token={archivedToken} isOwner onList={() => {}} onTransfer={() => {}} onArchive={() => {}} />);
  await screen.findByText("View asset");
  for (const label of ["Sell", "Transfer", "Permanent archive"]) expect(screen.queryByText(label)).toBeNull();
});

test("an owner's certificate shows Soulbound and offers neither Sell nor Transfer", async () => {
  const certificate = { ...token(false), service: "pop-protocol" } as unknown as ApiToken;
  openMenu(<TokenCard token={certificate} isOwner onList={() => {}} onTransfer={() => {}} onArchive={() => {}} />);
  await screen.findByText("Permanent archive");
  expect(screen.queryByText("Sell")).toBeNull();
  expect(screen.queryByText("Transfer")).toBeNull();
  expect(screen.getByText("Soulbound")).toBeTruthy();
});

test("an owner's ERC721 without a service still offers Sell", () => {
  expect(renderToStaticMarkup(<TokenCard token={token(false)} isOwner onList={() => {}} />)).toContain("Sell");
});

const originFor = (family: string) => ({
  family, standard: "ERC721", creator: null, createdAt: null,
  collection: { address: "0xc1", name: null, symbol: null }, soulbound: family === "pop", window: null, license: null,
}) as never;

test("an owner's certificate card shares as its main action and never sells", () => {
  const certificate = { ...token(false), service: "certificate-emission" } as unknown as ApiToken;
  const html = renderToStaticMarkup(<TokenCard token={certificate} isOwner origin={originFor("pop")} onList={() => {}} />);
  expect(html).toContain("Share");
  expect(html).not.toContain(">Sell<");
  expect(views(html)).toBe(0);
});

test("an owner's ticket card opens the asset as its main action", () => {
  const html = renderToStaticMarkup(<TokenCard token={token(false)} isOwner origin={originFor("ticket")} onList={() => {}} />);
  expect(html).toMatch(/href="[^"]*\/asset\/[^"]*"[^>]*>.*Open<\/a>/s);
});

test("a tradable owner card has View as main action and Sell on hover", () => {
  const html = renderToStaticMarkup(<TokenCard token={token(false)} isOwner origin={originFor("ip-nft")} onList={() => {}} />);
  expect(views(html)).toBe(1);
  expect(html).toContain("md:group-hover:flex");
  expect(html).toContain("Sell");
});

test("a listed owner card has no hover Sell", () => {
  expect(renderToStaticMarkup(<TokenCard token={token(true)} isOwner onList={() => {}} />)).not.toContain("md:group-hover:flex");
});

test("the hover Sell is a button outside the asset link", () => {
  cleanup();
  const view = render(<TokenCard token={token(false)} isOwner onList={() => {}} />);
  const sell = view.container.querySelector(".md\\:group-hover\\:flex button");
  expect(sell?.textContent).toContain("Sell");
  expect(sell?.closest("a")).toBeNull();
});
