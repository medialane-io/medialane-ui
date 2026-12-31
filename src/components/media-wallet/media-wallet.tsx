"use client";

import { useWalletNavigation } from "./navigation.js";
import { MediaWalletHome } from "./media-wallet-home.js";
import { MediaWalletSend } from "./media-wallet-send.js";
import { MediaWalletTokenDetail } from "./media-wallet-token-detail.js";
import { MediaWalletActivity } from "./media-wallet-activity.js";

export function MediaWallet() {
  const { view, viewKey, push, reset } = useWalletNavigation();
  switch (view.name) {
    case "home":
      return <MediaWalletHome key={viewKey} autoOpenFundAccount={view.autoOpenFundAccount} />;
    case "send":
      return <MediaWalletSend key={viewKey} initialToken={view.token} onNavigate={push} onDone={() => reset()} />;
    case "token":
      return <MediaWalletTokenDetail key={viewKey} token={view.token} />;
    case "activity":
      return <MediaWalletActivity key={viewKey} />;
  }
}
