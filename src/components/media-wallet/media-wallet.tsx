"use client";

import { useWalletNavigation } from "./navigation.js";
import { MediaWalletHome } from "./media-wallet-home.js";
import { SendScreen } from "./screens/send.js";
import { MediaWalletTokenDetail } from "./media-wallet-token-detail.js";
import { MediaWalletActivity } from "./media-wallet-activity.js";

export function MediaWallet() {
  const { view, viewKey } = useWalletNavigation();
  switch (view.name) {
    case "home":
      return <MediaWalletHome key={viewKey} autoOpenFundAccount={view.autoOpenFundAccount} />;
    case "send":
      return <SendScreen key={viewKey} token={view.token} />;
    case "token":
      return <MediaWalletTokenDetail key={viewKey} token={view.token} />;
    case "activity":
      return <MediaWalletActivity key={viewKey} />;
  }
}
