import { createContext, useContext, type ReactNode } from "react";
import type { AppWallet } from "../../utils/app-wallet.js";
import type { WalletToken } from "../../utils/media-wallet/wallet-tokens.js";
import type { RampStarknetConfig } from "../../utils/ramp-starknet.js";

export type MediaWalletView =
  | { name: "home"; autoOpenFundAccount?: boolean }
  | { name: "send"; token?: WalletToken }
  | { name: "token"; token: WalletToken }
  | { name: "activity" };

export interface MediaWalletHeaderIdentity {
  avatarUrl?: string | null;
  headline?: string;
  badge?: ReactNode;
}

export interface MediaWalletAppProps {
  wallet: AppWallet;
  resolveImage: (uri: string | null | undefined) => string | null;
  explorerUrl: string;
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
