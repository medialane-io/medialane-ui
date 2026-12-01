/** A token Ramp Network can deliver to a Starknet account, by Ramp's asset key. */
export type RampStarknetAsset = "STARKNET_USDC" | "STARKNET_STRK";

/**
 * An app's Ramp Network settings for Starknet accounts. The host API key identifies the app to Ramp and is
 * public by design: it travels in the widget URL.
 */
export interface RampStarknetConfig {
  hostApiKey: string;
  hostAppName: string;
  hostLogoUrl: string;
  /** The token selected when the widget opens. Defaults to USDC. */
  defaultAsset?: RampStarknetAsset;
}

const RAMP_APP_URL = "https://app.rampnetwork.com/";
const ENABLED_ASSETS: RampStarknetAsset[] = ["STARKNET_USDC", "STARKNET_STRK"];

/**
 * The Ramp Network purchase link that delivers to the Starknet account `address`, or null when the app has
 * no Ramp key. Ramp sends the tokens straight to the account; Medialane never
 * holds the money. Only the address is shared with Ramp.
 */
export function rampStarknetUrl(address: string | null | undefined, config: RampStarknetConfig | null | undefined): string | null {
  if (!address || !config?.hostApiKey) return null;
  const params = new URLSearchParams({
    hostApiKey: config.hostApiKey,
    hostAppName: config.hostAppName,
    hostLogoUrl: config.hostLogoUrl,
    userAddress: address,
    defaultFlow: "ONRAMP",
    enabledCryptoAssets: ENABLED_ASSETS.join(","),
    outAsset: config.defaultAsset ?? "STARKNET_USDC",
  });
  return `${RAMP_APP_URL}?${params}`;
}
