/** The coins NEAR Intents can turn into STRK on a Starknet account, by its asset id. */
export const NEAR_INTENTS_STARKNET_COINS = [
  { id: "usdc-base", symbol: "USDC", network: "Base", decimals: 6, assetId: "nep141:base-0x833589fcd6edb6e08f4c7c32d4f71b54bda02913.omft.near" },
  { id: "usdc-arbitrum", symbol: "USDC", network: "Arbitrum", decimals: 6, assetId: "nep141:arb-0xaf88d065e77c8cc2239327c5edb3a432268e5831.omft.near" },
  { id: "usdc-ethereum", symbol: "USDC", network: "Ethereum", decimals: 6, assetId: "nep141:eth-0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48.omft.near" },
  { id: "usdt-ethereum", symbol: "USDT", network: "Ethereum", decimals: 6, assetId: "nep141:eth-0xdac17f958d2ee523a2206206994597c13d831ec7.omft.near" },
  { id: "eth-base", symbol: "ETH", network: "Base", decimals: 18, assetId: "nep141:base.omft.near" },
  { id: "eth-ethereum", symbol: "ETH", network: "Ethereum", decimals: 18, assetId: "nep141:eth.omft.near" },
  { id: "btc-bitcoin", symbol: "BTC", network: "Bitcoin", decimals: 8, assetId: "nep141:btc.omft.near" },
] as const;

export type NearIntentsStarknetCoin = (typeof NEAR_INTENTS_STARKNET_COINS)[number];

export interface NearIntentsStarknetQuoteRequest {
  coin: NearIntentsStarknetCoin["id"];
  /** In whole coins, such as "0.5". */
  amount: string;
  /** The Starknet account that receives the STRK. */
  address: string;
  /** Where the coin goes back to, on its own network, if it can't be converted. */
  refundTo: string;
  /** Only the price, without a deposit address. */
  preview: boolean;
}

export interface NearIntentsStarknetQuote {
  amountIn: string;
  strk: string;
  usd: string;
  /** Absent on a preview. */
  depositAddress?: string;
  /** ISO time. Funds sent later may be lost. Absent on a preview. */
  sendBy?: string;
}

export type NearIntentsStarknetStatus = "waiting" | "converting" | "done" | "refunded" | "failed";
export type NearIntentsStarknetProblem = "refund-address" | "amount-too-low" | "unavailable";

export class NearIntentsStarknetError extends Error {
  constructor(
    readonly problem: NearIntentsStarknetProblem,
    /** The smallest amount accepted, in whole coins, for "amount-too-low". */
    readonly minimum?: string,
  ) {
    super(problem);
    this.name = "NearIntentsStarknetError";
  }
}

/** What was typed as a plain decimal: "0,5" is "0.5". */
export function normalizeCoinAmount(text: string): string {
  const [whole, ...fraction] = text.replace(/,/g, ".").replace(/[^0-9.]/g, "").split(".");
  return fraction.length ? `${whole}.${fraction.join("")}` : whole!;
}

async function read<T>(response: Promise<Response>): Promise<T> {
  const res = await response.catch(() => null);
  const body = await res?.json().catch(() => null);
  if (!res?.ok || !body) throw new NearIntentsStarknetError(body?.problem ?? "unavailable", body?.minimum);
  return body as T;
}

/** The price, and without `preview` a deposit address, from the app's server at `api`. */
export function requestNearIntentsStarknetQuote(api: string, request: NearIntentsStarknetQuoteRequest): Promise<NearIntentsStarknetQuote> {
  return read(fetch(`${api}/quote`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request) }));
}

export async function fetchNearIntentsStarknetStatus(api: string, depositAddress: string): Promise<NearIntentsStarknetStatus> {
  const { status } = await read<{ status: NearIntentsStarknetStatus }>(fetch(`${api}/status?${new URLSearchParams({ depositAddress })}`));
  return status;
}
