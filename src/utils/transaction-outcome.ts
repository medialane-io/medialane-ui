import { PasskeyCancelledError, PasskeyUnsupportedError, UserFacingError } from "@medialane/sdk";
import { SponsoredCallRejectedError } from "@medialane/sdk/starknet";

/**
 * Whether a transaction may have been sent although `signer.execute` failed with `error`.
 * Only a failure known to come before sending counts as not sent.
 */
export function executeMayHaveSent(error: unknown): boolean {
  if (error instanceof PasskeyCancelledError || error instanceof PasskeyUnsupportedError) return false;
  if (error instanceof SponsoredCallRejectedError) {
    return error.stage !== "build" && (error.code === undefined || error.code === "may_have_broadcast");
  }
  return !(error instanceof UserFacingError);
}
