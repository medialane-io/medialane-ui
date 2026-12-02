import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import type { MedialaneClient } from "@medialane/sdk/starknet";
import { MedialaneAppProvider, type MedialaneApp } from "./medialane-app.js";
import { FadeIn } from "./motion-primitives.js";

afterEach(() => cleanup());

const FRAMER_USERS = [
  "./motion-primitives.tsx",
  "./launchpad-services.tsx",
  "./collection-showcase.tsx",
  "./floating-comments-button.tsx",
  "./nav-command-dialog.tsx",
  "./nav-account-panel.tsx",
  "./media-wallet/media-wallet-panel.tsx",
];

test("components animate through LazyMotion's m, never the full motion component", async () => {
  for (const file of FRAMER_USERS) {
    const src = await Bun.file(new URL(file, import.meta.url)).text();
    expect(/import \{[^}]*\bmotion\b[^}]*\} from "framer-motion"/.test(src), file).toBe(false);
  }
});

test("animated content is visible before the animation features load", () => {
  const app = { getClient: () => ({}) as MedialaneClient, getSigner: () => { throw new Error("unused"); }, walletAddress: null, onRequireWallet: () => {} } as MedialaneApp;
  const view = render(
    <MedialaneAppProvider value={app}>
      <FadeIn>hello</FadeIn>
    </MedialaneAppProvider>,
  );
  expect(view.getByText("hello")).toBeTruthy();
});
