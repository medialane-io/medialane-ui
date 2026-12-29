import { MedialaneApiError, PasskeyCancelledError, UserFacingError } from "@medialane/sdk";
import { SponsoredCallRejectedError } from "@medialane/sdk/starknet";
import { WrongNetworkError, isBareExecuteFailure, isUserRejectedRequest, collectErrorText } from "./wallet-error.js";
import { describeWalletFailure, passkeyUnsupportedReason } from "./wallet-failure.js";
import { msg } from "../i18n/translate.js";

export const NOT_SUBMITTED = "The request was closed before it was signed, so nothing was sent.";
export const NETWORK_BUSY = "Too many requests reached Medialane at once. Wait one minute before repeating this.";
export const CONNECTION_FAILED = "The connection to Medialane dropped before an answer arrived. Check the internet connection, then repeat this.";
export const INSUFFICIENT_BALANCE = "The wallet balance is lower than the amount this needs. Add funds to continue.";

export interface ErrorNotice {
  title?: string;
  message: string;
  description?: string;
  isUserRejection: boolean;
  retryable: boolean;
}

const notice = (title: string | undefined, message: string, description?: string, retryable = true): ErrorNotice => ({
  title,
  message,
  description,
  isUserRejection: false,
  retryable,
});

function unexplained(error: unknown): ErrorNotice {
  const id = (error as { requestId?: unknown } | null)?.requestId;
  const reference = (typeof id === "string" && id !== "" ? id : crypto.randomUUID()).slice(0, 8);
  console.error("[medialane] unexplained failure", { reference, error });
  return notice(undefined, `This stopped for a reason Medialane could not identify. Share reference ${reference} with support to find out what happened.`);
}

function isBusy(error: unknown): boolean {
  return /-32001|unable to complete request|rate.?limit|too many requests/i.test(collectErrorText(error));
}

function isConnectionFailure(error: unknown): boolean {
  return /failed to fetch|fetch failed|load failed|networkerror when attempting/i.test(collectErrorText(error));
}

function apiReason(error: MedialaneApiError): string | undefined {
  const body = error.details;
  if (body && typeof body === "object" && "error" in body) {
    const reason = (body as { error?: unknown }).error;
    if (typeof reason === "string" && reason.trim() !== "") return reason;
  }
  return undefined;
}

export function describeError(error: unknown): ErrorNotice {
  if (error instanceof PasskeyCancelledError || isUserRejectedRequest(error)) {
    const unclear = isBareExecuteFailure(error) || error instanceof PasskeyCancelledError;
    return {
      title: msg("Request not completed"),
      message: NOT_SUBMITTED,
      description: unclear
        ? "Try again in a moment."
        : "The wallet did not sign.",
      isUserRejection: true,
      retryable: true,
    };
  }

  if (passkeyUnsupportedReason(error)) {
    return notice("Passkey not supported", describeWalletFailure(error).message);
  }

  if (error instanceof WrongNetworkError) {
    return notice(
      "Wrong network",
      "Switch the wallet to Starknet Mainnet.",
    );
  }

  if (error instanceof SponsoredCallRejectedError && error.code === "insufficient_balance") {
    return notice("Insufficient balance", INSUFFICIENT_BALANCE);
  }

  if (error instanceof UserFacingError) {
    return notice(undefined, error.message, undefined, error.retryable);
  }

  if (error instanceof MedialaneApiError) {
    if (error.status === 429) return notice("Service busy", NETWORK_BUSY);
    const reason = error.status >= 500 ? undefined : apiReason(error);
    return reason ? notice(undefined, reason, undefined, false) : unexplained(error);
  }

  if (isBusy(error)) {
    return notice("Service busy", NETWORK_BUSY);
  }

  if (isConnectionFailure(error)) {
    return notice("Connection problem", CONNECTION_FAILED);
  }

  const text = collectErrorText(error).toLowerCase();
  if (text.includes("insufficient") && /balance|allowance|funds/.test(text)) {
    return notice(
      "Insufficient balance",
      INSUFFICIENT_BALANCE,
      "Add funds to your wallet, then try again.",
    );
  }

  return unexplained(error);
}

export { UserFacingError };
