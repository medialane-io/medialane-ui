import { expect, test } from "bun:test";
import { WALLET_TOKENS } from "./wallet-tokens.js";
import { readTransfer } from "./read-transfer.js";

const token = (symbol: string) => WALLET_TOKENS.find((t) => t.symbol === symbol)!;
const STRK = token("STRK");
const USDC = token("USDC");
const OWNER = "0x036a80000000000000000000000000000000020d2";
const RECIPIENT = "0x36a8000000000000000000000000000000000030e3";

const read = (over: Partial<Parameters<typeof readTransfer>[0]> = {}) =>
  readTransfer({ to: RECIPIENT, amount: "1", token: STRK, owner: OWNER, balance: 10n ** 24n, ...over });

test.each(["12,5", "12.5"])("%s is twelve and a half", (amount) => {
  const { transfer, amountProblem } = read({ amount });
  expect(amountProblem).toBeNull();
  expect(transfer).toEqual({ token: STRK, recipient: RECIPIENT, amount: "12.5", amountRaw: 12_500_000_000_000_000_000n });
});

test.each(["1.234,56", "1,234.56", "1.2.3", "1e3", "-1", "1 000"])("%s is refused, not guessed", (amount) => {
  expect(read({ amount })).toMatchObject({ transfer: null, amountProblem: "amount" });
});

test.each(["0", "0,", "0,00", ",", "."])("%s is not finished, so it is neither sent nor a mistake", (amount) => {
  expect(read({ amount })).toEqual({ transfer: null, recipientProblem: null, amountProblem: null });
});

test("more decimals than the token has are refused, not cut", () => {
  expect(read({ token: USDC, amount: "1.1234567" })).toMatchObject({ transfer: null, amountProblem: "amount" });
  expect(read({ token: USDC, amount: "1.123456" }).transfer?.amountRaw).toBe(1_123_456n);
});

test("empty fields are not problems, and there is nothing to send", () => {
  expect(read({ amount: "" })).toEqual({ transfer: null, recipientProblem: null, amountProblem: null });
  expect(read({ to: " " })).toEqual({ transfer: null, recipientProblem: null, amountProblem: null });
});

test("the balance is the limit, when it is known", () => {
  const one = 10n ** 18n;
  expect(read({ balance: one - 1n })).toMatchObject({ transfer: null, amountProblem: "balance" });
  expect(read({ balance: one }).transfer).toBeTruthy();
  expect(read({ balance: null }).transfer).toBeTruthy();
});

test.each(["abc", "123", "0x0", "0xzz", `${RECIPIENT}${"0".repeat(40)}`])("%s is not an address to send to", (to) => {
  expect(read({ to })).toMatchObject({ transfer: null, recipientProblem: "address" });
});

test("the person's own address and the token's contract are refused", () => {
  expect(read({ to: OWNER.replace("0x0", "0x") }).recipientProblem).toBe("own-address");
  expect(read({ to: STRK.address }).recipientProblem).toBe("token-contract");
});

test("spaces around the address are ignored", () => {
  expect(read({ to: `  ${RECIPIENT}\n` }).transfer?.recipient).toBe(RECIPIENT);
});

test("without a wallet there is nothing to send", () => {
  expect(read({ owner: null }).transfer).toBeNull();
});
