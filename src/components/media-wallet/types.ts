import { createContext, useContext, type ReactNode } from "react";
import type { MediaWallet, StarknetVenueSigner } from "@medialane/sdk/starknet";
import type { WalletToken } from "../../utils/media-wallet/wallet-tokens.js";
import type { RampStarknetConfig } from "../../utils/ramp-starknet.js";

export type MediaWalletView =
  | { name: "home"; autoOpenFundAccount?: boolean }
  | { name: "send"; token?: WalletToken }
  | { name: "token"; token: WalletToken }
  | { name: "activity" };

export type WalletWriteStatus = "idle" | "processing" | "confirming" | "success" | "error";

export interface WalletWriteAction {
  run: (execute: (signer: StarknetVenueSigner) => Promise<{ txHash: string } | void>) => Promise<void>;
  status: WalletWriteStatus;
  reset: () => void;
  error: string | null;
}

export interface MediaWalletSession {
  address: string | null;
  hasWallet: boolean;
  isDeployed: boolean | null;
  signer: StarknetVenueSigner | null;
}

export interface MediaWalletHeaderIdentity {
  avatarUrl?: string | null;
  headline?: string;
  badge?: ReactNode;
}

export interface MediaWalletAppProps {
  wallet: Pick<MediaWallet, "completeDeployment">;
  useWalletSession: () => MediaWalletSession;
  useWriteAction: () => WalletWriteAction;
  resolveImage: (uri: string | null | undefined) => string | null;
  explorerUrl: string;
  useAccountEmail: () => string | null;
  useEmailStatus: () => { email: string | null; emailVerified: boolean; deadline?: string | null } | null;
  emailBanner: { href: string; text: (deadline: string | null | undefined) => string };
  useHeaderIdentity?: (address: string) => MediaWalletHeaderIdentity;
  /** The ways to fund the Starknet account offered under "Fund your account". */
  starknetFunding?: StarknetFundingOptions;
}

/**
 * Ways to fund a Starknet account, listed after "Fund your account" under
 * "Receive from Starknet wallet". Each row appears only when set.
 */
export interface StarknetFundingOptions {
  /** "Add money with MoonPay": the MoonPay link for the account, signed by the app's server. */
  moonPayStarknetBuyUrl?: ((address: string) => string) | null;
  /** "Add money with Ramp": Ramp Network settings. */
  rampStarknet?: RampStarknetConfig | null;
  /** "Ramp with Layerswap": needs no key. */
  layerswapStarknet?: boolean;
  /** "Ramp funds with NEAR Intents": the app's route that asks NEAR Intents for prices, addresses and status. */
  nearIntentsStarknetApi?: string | null;
}

export const MediaWalletAppContext = createContext<MediaWalletAppProps | null>(null);

export function useMediaWalletApp(): MediaWalletAppProps {
  const app = useContext(MediaWalletAppContext);
  if (!app) throw new Error("useMediaWalletApp must be used inside MediaWalletOverlay");
  return app;
}
