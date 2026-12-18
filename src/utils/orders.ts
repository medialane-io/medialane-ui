import type { ApiToken } from "@medialane/sdk";
import { isExpired } from "./time.js";
import { isSameAddress } from "./same-address.js";

type OrderLike = { offer: { itemType: string } };
type TokenOrder = NonNullable<ApiToken["activeOrders"]>[number];

/** An order that offers the asset for a price: a sale. */
export function isSaleOrder(order: OrderLike): boolean {
  return order.offer.itemType === "ERC721" || order.offer.itemType === "ERC1155";
}

/** An order that offers a payment token for the asset: an offer. */
export function isOfferOrder(order: OrderLike): boolean {
  return order.offer.itemType === "ERC20";
}

/**
 * The token's live sale. An ERC-721 has one owner, so any sale is theirs; an ERC-1155 is held by many,
 * so with a holder only that holder's sale counts.
 */
export function tokenSale(token: Pick<ApiToken, "standard" | "activeOrders">, holder?: string | null): TokenOrder | undefined {
  return token.activeOrders?.find(
    (o) => isSaleOrder(o) && !isExpired(o.endTime) && (token.standard !== "ERC1155" || !holder || isSameAddress(o.offerer, holder)),
  );
}
