import type { ReactNode } from "react";
import { SWRConfig } from "swr";
import type { Call } from "starknet";
import { MedialaneAppProvider, type MedialaneApp } from "../components/medialane-app.js";

const SIGNED_KINDS = new Set(["listing", "offer", "cancel", "counter-offer"]);

export interface FakeMarketplaceControl {
  intents: { kind: string; params: Record<string, unknown> }[];
  executed: Call[][];
  signatures: number;
  refuseSignature: boolean;
  refuseExecute: boolean;
  hang: boolean;
  failAfterSubmit: boolean;
  emptyWallet: boolean;
  clear(): void;
}

/** A MedialaneApp whose client and signer run the real marketplace layer against in-memory fakes. */
export function createFakeMarketplaceApp(overrides: Partial<MedialaneApp> = {}) {
  const control: FakeMarketplaceControl = {
    intents: [],
    executed: [],
    signatures: 0,
    refuseSignature: false,
    refuseExecute: false,
    hang: false,
    failAfterSubmit: false,
    emptyWallet: false,
    clear() {
      Object.assign(control, { intents: [], executed: [], signatures: 0, refuseSignature: false, refuseExecute: false, hang: false, failAfterSubmit: false, emptyWallet: false });
    },
  };
  const call = (kind: string): Call => ({ contractAddress: "0xmkt", entrypoint: kind, calldata: [] });
  const client = {
    purchaseCost: (order: { consideration?: { startAmount?: string } }, quantity: number | bigint | string = 1) => {
      const gross = BigInt(order.consideration?.startAmount ?? "0") * BigInt(quantity);
      return { gross, fee: 0n, total: gross, feeBps: 0 };
    },
    createIntent: async (kind: string, params: Record<string, unknown>) => {
      control.intents.push({ kind, params });
      return SIGNED_KINDS.has(kind)
        ? { id: `intent-${kind}`, requiresSignature: true, typedData: { primaryType: "Order" } }
        : { id: `intent-${kind}`, requiresSignature: false, calls: [call(kind)] };
    },
    api: {
      intents: {
        submitSignature: async (id: string) => ({ calls: [call(id)] }),
        confirm: async () => ({}),
        get: async () => ({ status: control.failAfterSubmit ? "FAILED" : "CONFIRMED", orderHash: null }),
        syncTransaction: async () => ({ pending: false }),
      },
      collections: { get: async () => ({ standard: "ERC721" }) },
      rewards: { config: async () => null },
      platform: { swapQuote: async () => ({ sellAmount: "1", buyAmount: "1" }) },
    },
    provider: {
      getTransactionReceipt: async () => ({ execution_status: "SUCCEEDED" }),
      callContract: async () => (control.emptyWallet ? ["0x0", "0x0"] : ["0xffffffffffffffffffffffff", "0x0"]),
    },
  };
  const signer = {
    address: "0xabc",
    signTypedData: async () => {
      if (control.refuseSignature) throw new Error("Signature refused");
      control.signatures++;
      return ["0x1", "0x2"];
    },
    execute: async (calls: Call[]) => {
      if (control.hang) return new Promise<{ txHash: string }>(() => {});
      if (control.refuseExecute) throw new Error("Transaction refused");
      control.executed.push(calls);
      return { txHash: "0xtx" };
    },
  };
  const app: MedialaneApp = {
    getClient: () => client as never,
    getSigner: () => signer,
    walletAddress: signer.address,
    signedIn: true,
    onRequireWallet: () => {},
    connectLabel: "Connect wallet",
    resolveImage: (uri) => uri ?? null,
    ...overrides,
  };
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
        <MedialaneAppProvider value={app}>{children}</MedialaneAppProvider>
      </SWRConfig>
    );
  }
  return { control, app, Wrapper };
}
