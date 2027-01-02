import type { ReactNode } from "react";
import { SWRConfig, unstable_serialize } from "swr";
import type { ApiSession } from "@medialane/sdk";
import type { RecoveryKey, SealedOwner } from "@medialane/sdk/starknet";
import type { AppWallet } from "./utils/app-wallet.js";

export const TEST_WALLET = "0x36a8000000000000000000000000000000000020d2";

export const testOwner = (address = TEST_WALLET): SealedOwner =>
  ({ address, ownerPubKey: "0xabc", credentialId: "c", iv: "i", ciphertext: "x" }) as SealedOwner;

export interface TestChain {
  deployed: () => Promise<boolean>;
  owner: () => Promise<boolean>;
  account: () => Promise<{ walletAddress: string; needsKeySetup: boolean } | null>;
  receipt: () => Promise<object>;
  /** More of the account API. */
  accountApi: object;
  /** More of the Media Wallet. */
  media: object;
}

/** An app wallet with an in-memory key store and a chain the test controls. */
export function testWallet({ stored = testOwner(), pending = null, ...over }: Partial<TestChain> & { stored?: SealedOwner | null; pending?: SealedOwner | null } = {}) {
  const chain: TestChain = {
    deployed: async () => true,
    owner: async () => true,
    account: async () => ({ walletAddress: stored?.address ?? TEST_WALLET, needsKeySetup: false }),
    receipt: async () => ({ execution_status: "SUCCEEDED" }),
    accountApi: {},
    media: {},
    ...over,
  };
  let recovering: SealedOwner | null = null;
  let linking: SealedOwner | null = null;
  const listeners = new Set<() => void>();
  const locked: string[] = [];
  const synced: string[] = [];
  const save = (next: SealedOwner | null) => {
    stored = next;
    for (const listener of listeners) listener();
  };
  const client = {
    provider: {
      getClassHashAt: async () => {
        if (await chain.deployed()) return "0x1";
        throw Object.assign(new Error("Contract not found"), { code: 20 });
      },
      getTransactionReceipt: () => chain.receipt(),
    },
    api: {
      account: { sessionWallet: () => chain.account(), ...chain.accountApi },
      intents: { syncTransaction: async (hash: string) => void synced.push(hash) },
    },
  };
  const wallet = {
    getClient: () => client,
    ownerStore: {
      load: () => stored,
      loadReplacement: () => pending,
      save,
      loadRecovery: () => recovering,
      saveRecovery: (next: SealedOwner) => void (recovering = next),
      clearRecovery: () => void (recovering = null),
      loadLink: () => linking,
      saveLink: (next: SealedOwner) => void (linking = next),
      clearLink: () => void (linking = null),
      notifyChange: () => save(stored),
      onChange: (listener: () => void) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    },
    passkeyOwner: {
      createOwnerKey: async () => ({ privateKeyHex: "0x1", sealed: testOwner() }),
      sealImportedOwnerKey: async (key: RecoveryKey) => ({ ...testOwner(key.walletAddress), ownerPubKey: "0xdef" }),
      unlockOwnerKey: async () => "0x" + "12".repeat(16),
    },
    mediaWallet: {
      isOwnerOf: () => chain.owner(),
      signerFor: (sealed: SealedOwner) => ({ address: sealed.address, execute: async () => ({ txHash: "0xtx" }), signTypedData: async () => ["0x1"] }),
      lock: (address: string) => void locked.push(address),
      completeDeployment: async () => {},
      getOwners: async () => [],
      getGuardians: async () => [],
      getEscape: async () => null,
      ...chain.media,
    },
  } as unknown as AppWallet;
  return { wallet, chain, save, locked, synced };
}

export const testSession = (over: Partial<ApiSession> = {}): ApiSession =>
  ({ accountId: "a1", publicId: "acc_1", walletAddress: TEST_WALLET, email: "me@example.com", emailDeadline: null, ...over }) as ApiSession;

/** Renders as someone signed in. `deployed` answers the deployment check before it runs, so the first render already has a wallet. */
export function SignedIn({ session = testSession(), deployed, children }: { session?: ApiSession | null; deployed?: boolean; children: ReactNode }) {
  const fallback: Record<string, unknown> = { "/api/session": session };
  if (deployed !== undefined && session?.walletAddress) fallback[unstable_serialize(["wallet-deployed", session.walletAddress])] = deployed;
  return (
    <SWRConfig value={{ provider: () => new Map(), fallback, revalidateIfStale: false }}>
      {children}
    </SWRConfig>
  );
}
