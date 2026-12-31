import { expect, test } from "bun:test";
import { PasskeyCancelledError, PasskeyUnsupportedError, UserFacingError } from "@medialane/sdk";
import { SponsoredCallRejectedError } from "@medialane/sdk/starknet";
import { executeMayHaveSent } from "./transaction-outcome.js";

test.each([
  ["a cancelled passkey", new PasskeyCancelledError(), false],
  ["an unsupported passkey", new PasskeyUnsupportedError("no-prf"), false],
  ["a refusal while preparing", new SponsoredCallRejectedError("no", { stage: "build", status: 502 }), false],
  ["a refusal with a reason", new SponsoredCallRejectedError("no", { stage: "execute", status: 422, code: "insufficient_balance" }), false],
  ["a declined network fee", new UserFacingError("Medialane can't pay the network fee for this action."), false],
  ["a possible broadcast", new SponsoredCallRejectedError("maybe", { stage: "execute", status: 502, code: "may_have_broadcast" }), true],
  ["a refusal without a reason", new SponsoredCallRejectedError("no", { stage: "execute", status: 504 }), true],
  ["a dropped connection", new TypeError("Failed to fetch"), true],
  ["anything else", "unexpected", true],
] as const)("%s", (_name, error, expected) => {
  expect(executeMayHaveSent(error)).toBe(expected);
});
