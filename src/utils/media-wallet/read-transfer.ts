import { parseAmount } from "@medialane/sdk";
import { validateAndParseAddress } from "starknet";
import type { WalletToken } from "./wallet-tokens.js";

export interface ReadTransfer {
  /** Set only when nothing is wrong and nothing is missing. */
  transfer: { token: WalletToken; recipient: string; amount: string; amountRaw: bigint } | null;
  recipientProblem: "address" | "own-address" | "token-contract" | null;
  amountProblem: "amount" | "balance" | null;
}

function readAddress(text: string): bigint | null {
  if (!/^0x[0-9a-f]{1,64}$/i.test(text)) return null;
  try {
    return BigInt(validateAndParseAddress(text)) || null;
  } catch {
    return null;
  }
}

/** A comma or a point is the decimal mark. Anything unclear is null, never a guess. Zero may be unfinished typing. */
function readAmount(text: string, decimals: number): { amount: string; raw: bigint } | null {
  const match = /^(\d*)(?:[.,](\d*))?$/.exec(text);
  if (!match) return null;
  const [, whole = "", fraction = ""] = match;
  if (fraction.length > decimals) return null;
  const amount = fraction ? `${whole || "0"}.${fraction}` : whole || "0";
  return { amount, raw: BigInt(parseAmount(amount, decimals)) };
}

/** Reads what was typed in Send as a transfer, or says what is wrong with it. */
export function readTransfer({ to, amount, token, owner, balance }: {
  to: string;
  amount: string;
  token: WalletToken;
  owner: string | null;
  balance: bigint | null;
}): ReadTransfer {
  const recipient = to.trim();
  const typed = amount.trim();
  const address = readAddress(recipient);
  const read = readAmount(typed, token.decimals);

  let recipientProblem: ReadTransfer["recipientProblem"] = null;
  if (recipient && address === null) recipientProblem = "address";
  else if (address !== null && owner && address === BigInt(owner)) recipientProblem = "own-address";
  else if (address !== null && address === BigInt(token.address)) recipientProblem = "token-contract";

  let amountProblem: ReadTransfer["amountProblem"] = null;
  if (typed && !read) amountProblem = "amount";
  else if (read && balance !== null && read.raw > balance) amountProblem = "balance";

  const ready = owner && address !== null && read && read.raw > 0n && !recipientProblem && !amountProblem;
  return {
    transfer: ready ? { token, recipient, amount: read.amount, amountRaw: read.raw } : null,
    recipientProblem,
    amountProblem,
  };
}
