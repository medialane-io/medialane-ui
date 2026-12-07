import { afterEach, expect, mock, test } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import type { ApiOrder } from "@medialane/sdk";

mock.module("next/image", () => ({ default: ({ alt }: { alt?: string }) => <span data-alt={alt} /> }));

const { ListingCard } = await import("./listing-card.js");
const { ListingCardMenu } = await import("./listing-card-menu.js");

afterEach(() => cleanup());

const order = (itemType: string) => ({
  orderHash: "o", nftContract: "0xc1", nftTokenId: "7", chain: "STARKNET", offer: { itemType },
  price: { formatted: "1", currency: "STRK" }, token: { name: "Work", image: null },
}) as unknown as ApiOrder;

test("the buttons and the menu are outside the card's link, so using them or the Report window never opens the asset", () => {
  render(<ListingCard order={order("ERC721")} onBuy={() => {}} overflowMenu={<ListingCardMenu order={order("ERC721")} />} />);
  expect(screen.getByText("Work").closest("a")?.getAttribute("href")).toContain("/asset/");
  expect(screen.getByRole("button", { name: "Buy" }).closest("a")).toBeNull();
  expect(screen.getByRole("button", { name: "More actions" }).closest("a")).toBeNull();
});

test("a card without Buy shows View, for offers and for your own listings", () => {
  for (const node of [<ListingCard order={order("ERC20")} onBuy={() => {}} />, <ListingCard order={order("ERC721")} />]) {
    cleanup();
    const { container } = render(node);
    expect(screen.getByRole("link", { name: "View" }).getAttribute("href")).toContain("/asset/");
    expect(screen.queryByRole("button", { name: "Buy" })).toBeNull();
    expect(container.querySelector("a a")).toBeNull();
  }
});
