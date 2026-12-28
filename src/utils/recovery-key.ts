import { UserFacingError, isDeployed, parseRecoveryKey, type RecoveryKey, type SealedOwner } from "@medialane/sdk/starknet";
import { msg } from "../i18n/translate.js";
import type { AppWallet } from "./app-wallet.js";

/** The recovery key in what was typed or pasted, or null when there is none. */
export function readRecoveryKey(input: string): RecoveryKey | null {
  try {
    return parseRecoveryKey(input);
  } catch {
    return null;
  }
}

/** Protects the key with a new passkey, and refuses it unless it opens its wallet onchain. Saves nothing. */
export async function sealRecoveryKey({ getClient, passkeyOwner, mediaWallet }: AppWallet, key: RecoveryKey): Promise<SealedOwner> {
  const sealed = await passkeyOwner.sealImportedOwnerKey(key);
  const opens = (await isDeployed(getClient().provider, sealed.address)) && (await mediaWallet.isOwnerOf(sealed.address, sealed.ownerPubKey));
  if (!opens) {
    throw new UserFacingError(msg("This key does not open a wallet."));
  }
  return sealed;
}
