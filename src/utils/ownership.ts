import { normalizeAddress } from "@medialane/sdk";
import { isSameAddress } from "./same-address.js";

export function checkIsOwner(
  token: { owner?: string | null; balances?: Array<{ owner: string; amount: string }> | null } | null | undefined,
  walletAddress: string | null | undefined,
  walletBalance?: string | null
): boolean {
  if (!token || !walletAddress) return false;
  const normalizedWallet = normalizeAddress("STARKNET", walletAddress);
  if (token.balances != null && token.balances.length > 0) {
    if (walletBalance != null) return BigInt(walletBalance) > 0n;
    return token.balances.some(
      (b) => normalizeAddress("STARKNET", b.owner) === normalizedWallet && BigInt(b.amount) > 0n
    );
  }
  if (!token.owner) return false;
  return normalizeAddress("STARKNET", token.owner) === normalizedWallet;
}

/** How many copies a wallet holds, or undefined when the token does not list it among its holders. */
export function quantityHeld(
  token: { balances?: Array<{ owner: string; amount: string }> | null },
  holder: string | null | undefined,
): number | undefined {
  const amount = token.balances?.find((b) => isSameAddress(b.owner, holder))?.amount;
  return amount == null ? undefined : Number(amount);
}
