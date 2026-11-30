import { afterEach, expect, mock, test } from "bun:test";

mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/", useRouter: () => ({ push: () => {} }) }));

const { cleanup, render, waitFor } = await import("@testing-library/react");
const { SWRConfig } = await import("swr");
const { MedialaneAppProvider } = await import("./medialane-app.js");
const { PortfolioLicensingPage } = await import("./portfolio-licensing-page.js");
import type { MedialaneApp } from "./medialane-app.js";
import type { MedialaneClient } from "@medialane/sdk/starknet";

afterEach(() => cleanup());

const offer = {
  id: "o1", status: "PENDING", originalContract: "0xc1", originalTokenId: "1", creatorAddress: "0xa", requesterAddress: "0xb",
  message: "please", licenseType: "CC-BY", commercial: false, derivatives: true, royaltyPct: null, approvedCollection: null,
  remixContract: null, remixTokenId: null, orderHash: null, createdAt: "2026-11-29T00:00:00Z", expiresAt: "2026-12-29T00:00:00Z", updatedAt: "2026-11-29T00:00:00Z",
};

const app = {
  getClient: () => ({ api: { remix: { list: async ({ role }: { role: string }) => ({ data: role === "creator" ? [offer] : [], meta: { total: role === "creator" ? 1 : 0 } }) } } }) as unknown as MedialaneClient,
  getSigner: () => { throw new Error("unused"); },
  walletAddress: "0xa",
  signedIn: true,
  onRequireWallet: () => {},
} as MedialaneApp;

test("the licensing page lists requests received and sent, with the app's approve dialog", async () => {
  const Approve = () => <div>approve dialog</div>;
  const view = render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MedialaneAppProvider value={app}>
        <PortfolioLicensingPage ApproveDialog={Approve} />
      </MedialaneAppProvider>
    </SWRConfig>,
  );
  await waitFor(() => expect(view.getByText(/please/)).toBeTruthy());
  expect(view.getByText("License requests received")).toBeTruthy();
  expect(view.getByText("License requests sent")).toBeTruthy();
  expect(view.getByText("You haven't sent any license requests yet.")).toBeTruthy();
  expect(view.getByText("approve dialog")).toBeTruthy();
});
