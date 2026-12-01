const LAYERSWAP_APP_URL = "https://layerswap.io/app";

/**
 * The Layerswap link that moves funds from an exchange or another network to
 * the Starknet account `address`, native USDC selected first. No key needed;
 * only the address is shared with Layerswap.
 */
export function layerswapStarknetUrl(address: string | null | undefined): string | null {
  if (!address) return null;
  const params = new URLSearchParams({
    to: "STARKNET_MAINNET",
    toAsset: "USDC",
    destination_address: address,
    lockTo: "true",
  });
  return `${LAYERSWAP_APP_URL}?${params}`;
}
