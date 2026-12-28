import { formatAmount } from "@medialane/sdk";
import { executeIntent, mintedTokenIdFromReceipt } from "@medialane/sdk/starknet";
import { uploadJsonToIpfs } from "../ipfs-upload.js";
import type { ApiRemixOffer as RemixOffer } from "@medialane/sdk";
import { LICENSE_TYPES } from "../../data/ip.js";
import { royaltyBps } from "../license-terms.js";
import { createListing, type MarketplaceContext } from "./intents.js";

export interface RemixCollection {
  contractAddress: string;
  collectionId: string | null;
  standard: "ERC721" | "ERC1155";
}

export interface RemixApprovalInput {
  offer: RemixOffer;
  collection: RemixCollection;
  name: string;
}

interface ApprovalOptions {
  pollIntervalMs?: number;
  listingWaitMs?: number;
}

const LISTING_DURATION_SECONDS = 30 * 24 * 60 * 60;
const LISTING_LOOKUP_INTERVAL_MS = 2000;
const LISTING_LOOKUP_WAIT_MS = 15_000;

/** An offer only says whether derivatives are allowed; a share-alike license adds its own condition. */
function grantedDerivatives({ derivatives, licenseType }: RemixOffer) {
  if (!derivatives) return "Not Allowed";
  return LICENSE_TYPES.find((l) => l.value === licenseType)?.derivatives === "Share-Alike" ? "Share-Alike" : "Allowed";
}

function remixMetadata(offer: RemixOffer, name: string, creator: string) {
  return {
    name,
    description: `Remix of Token #${offer.originalTokenId}`,
    image: "",
    attributes: [
      { trait_type: "Parent Contract", value: offer.originalContract },
      { trait_type: "Parent Token ID", value: offer.originalTokenId },
      { trait_type: "Remix Type", value: "Derivative" },
      { trait_type: "License", value: offer.licenseType },
      { trait_type: "Commercial Use", value: offer.commercial ? "Yes" : "No" },
      { trait_type: "Derivatives", value: grantedDerivatives(offer) },
      ...(offer.royaltyPct != null ? [{ trait_type: "Royalty", value: `${offer.royaltyPct}%` }] : []),
      { trait_type: "Creator", value: creator },
    ],
  };
}

async function findActiveListing(
  { client }: MarketplaceContext,
  { contractAddress, standard }: RemixCollection,
  tokenId: string,
  waitMs: number,
): Promise<string | null> {
  const deadline = Date.now() + waitMs;
  for (;;) {
    try {
      const { data } = await client.api.orders.forToken(contractAddress, tokenId);
      const listing = data?.find((o) => o.status === "ACTIVE" && o.offer.itemType === standard);
      if (listing) return listing.orderHash;
    } catch {
    }
    if (Date.now() + LISTING_LOOKUP_INTERVAL_MS > deadline) return null;
    await new Promise((r) => setTimeout(r, LISTING_LOOKUP_INTERVAL_MS));
  }
}

export async function approveRemix(
  ctx: MarketplaceContext,
  { offer, collection, name }: RemixApprovalInput,
  { pollIntervalMs, listingWaitMs = LISTING_LOOKUP_WAIT_MS }: ApprovalOptions = {},
): Promise<{ contract: string; tokenId: string }> {
  const { client, signer } = ctx;
  const owner = signer.address;
  const is1155 = collection.standard === "ERC1155";

  const tokenUri = await uploadJsonToIpfs(client.api, remixMetadata(offer, name, owner));
  const royalty = royaltyBps(offer.royaltyPct ?? 0);
  const mintIntent = await client.createIntent("mint", is1155
    ? { service: "mip-erc1155", owner, recipient: owner, collectionContract: collection.contractAddress, tokenUri, value: "1", royaltyBps: royalty }
    : { service: "mip-erc721", owner, collectionId: collection.collectionId!, recipient: owner, tokenUri, royaltyBps: royalty });
  const { receipt } = await executeIntent(signer, client, mintIntent, { confirm: false });
  const tokenId = mintedTokenIdFromReceipt(receipt, collection.contractAddress);
  if (!tokenId) throw new Error("Minted, but could not read the assigned token id from the receipt");

  const listing = await createListing(ctx, {
    assetContract: collection.contractAddress,
    tokenId,
    price: offer.price ? formatAmount(offer.price.raw, offer.price.decimals) : "0",
    currencySymbol: offer.price?.currency ?? "STRK",
    durationSeconds: LISTING_DURATION_SECONDS,
    tokenStandard: is1155 ? "ERC1155" : undefined,
    amount: is1155 ? "1" : undefined,
  }, { pollIntervalMs });

  const orderHash = listing.orderHash ?? await findActiveListing(ctx, collection, tokenId, listingWaitMs);
  if (!orderHash) throw new Error("Could not confirm listing orderHash — check portfolio shortly");

  await client.api.remix.confirm(offer.id, {
    remixContract: collection.contractAddress,
    remixTokenId: tokenId,
    approvedCollection: collection.contractAddress,
    orderHash,
  });
  return { contract: collection.contractAddress, tokenId };
}
