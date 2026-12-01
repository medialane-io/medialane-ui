import { expect, test } from "bun:test";
import { layerswapStarknetUrl } from "./layerswap-starknet.js";

const ADDRESS = "0x36a8000000000000000000000000000000000020d2";

test("no link without an address", () => {
  expect(layerswapStarknetUrl(null)).toBeNull();
});

test("the link sends USDC to the account on Starknet, network locked", () => {
  const url = new URL(layerswapStarknetUrl(ADDRESS)!);
  expect(url.origin + url.pathname).toBe("https://layerswap.io/app");
  expect(Object.fromEntries(url.searchParams)).toEqual({
    to: "STARKNET_MAINNET",
    toAsset: "USDC",
    destination_address: ADDRESS,
    lockTo: "true",
  });
});
