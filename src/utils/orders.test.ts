import { expect, test } from "bun:test";
import type { ApiToken } from "@medialane/sdk";
import { isOfferOrder, isSaleOrder, tokenSale } from "./orders.js";

const ME = "0x" + "a".repeat(64);
const BOB = "0x" + "b".repeat(64);
const order = (itemType: string, over: Record<string, unknown> = {}) => ({ orderHash: itemType, offerer: ME, endTime: "0", offer: { itemType }, ...over });
const token = (standard: string, activeOrders: unknown[]) => ({ standard, activeOrders }) as unknown as ApiToken;

test("an order offering the asset is a sale; one offering a payment token is an offer", () => {
  expect(isSaleOrder(order("ERC721"))).toBe(true);
  expect(isSaleOrder(order("ERC1155"))).toBe(true);
  expect(isSaleOrder(order("ERC20"))).toBe(false);
  expect(isOfferOrder(order("ERC20"))).toBe(true);
  expect(isOfferOrder(order("ERC721"))).toBe(false);
});

test("a token's sale skips offers, even when an offer comes first", () => {
  expect(tokenSale(token("ERC721", [order("ERC20"), order("ERC721")]))?.orderHash).toBe("ERC721");
  expect(tokenSale(token("ERC721", [order("ERC20")]))).toBeUndefined();
});

test("an expired sale is no sale", () => {
  expect(tokenSale(token("ERC721", [order("ERC721", { endTime: "1000" })]))).toBeUndefined();
});

test("for an ERC-1155 held by many, the holder's own sale is theirs; others' are not", () => {
  const t = token("ERC1155", [order("ERC1155", { orderHash: "bob", offerer: BOB }), order("ERC1155", { orderHash: "mine" })]);
  expect(tokenSale(t, ME)?.orderHash).toBe("mine");
  expect(tokenSale(token("ERC1155", [order("ERC1155", { offerer: BOB })]), ME)).toBeUndefined();
  expect(tokenSale(t)?.orderHash).toBe("bob");
});
