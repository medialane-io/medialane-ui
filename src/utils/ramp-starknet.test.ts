import { expect, test } from "bun:test";
import { rampStarknetUrl, type RampStarknetConfig } from "./ramp-starknet.js";

const ADDRESS = "0x36a8000000000000000000000000000000000020d2";
const config: RampStarknetConfig = { hostApiKey: "key", hostAppName: "Medialane", hostLogoUrl: "https://medialane.io/icon.png" };

test("no link without a key or an address", () => {
  expect(rampStarknetUrl(ADDRESS, null)).toBeNull();
  expect(rampStarknetUrl(ADDRESS, { ...config, hostApiKey: "" })).toBeNull();
  expect(rampStarknetUrl(null, config)).toBeNull();
});

test("the link buys Starknet USDC or STRK for the account", () => {
  const url = new URL(rampStarknetUrl(ADDRESS, config)!);
  expect(url.origin).toBe("https://app.rampnetwork.com");
  expect(Object.fromEntries(url.searchParams)).toEqual({
    hostApiKey: "key",
    hostAppName: "Medialane",
    hostLogoUrl: "https://medialane.io/icon.png",
    userAddress: ADDRESS,
    defaultFlow: "ONRAMP",
    enabledCryptoAssets: "STARKNET_USDC,STARKNET_STRK",
    outAsset: "STARKNET_USDC",
  });
});

test("the app picks the token selected first", () => {
  const url = new URL(rampStarknetUrl(ADDRESS, { ...config, defaultAsset: "STARKNET_STRK" })!);
  expect(url.searchParams.get("outAsset")).toBe("STARKNET_STRK");
});
