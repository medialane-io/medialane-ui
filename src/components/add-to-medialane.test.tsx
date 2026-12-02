import { afterEach, expect, test, mock } from "bun:test";

mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/", useRouter: () => ({ push: () => {} }) }));
mock.module("next/image", () => ({ default: ({ alt }: { alt?: string }) => <span data-alt={alt} /> }));

const { cleanup, render, waitFor, fireEvent } = await import("@testing-library/react");
const { SWRConfig } = await import("swr");
const { AssetPage } = await import("./asset-page.js");
const { MedialaneAppProvider } = await import("./medialane-app.js");
import type { ApiCollection } from "@medialane/sdk";
import type { MedialaneApp } from "./medialane-app.js";

afterEach(() => cleanup());

const notFound = async () => {
  throw Object.assign(new Error("Not found"), { status: 404 });
};

const renderAsset = (opts: { collection: (() => Promise<ApiCollection>) | null; requestAdd?: (c: string) => Promise<{ status: string }> }) => {
  const requests: string[] = [];
  const signIns: number[] = [];
  const client = {
    api: new Proxy(
      {
        tokens: { get: notFound },
        collections: {
          get: opts.collection ?? notFound,
          requestAdd: opts.requestAdd ?? (async (c: string) => (requests.push(c), { status: "REQUESTED" })),
        },
      } as Record<string, unknown>,
      { get: (target, key: string) => target[key] ?? (async () => ({ data: [], meta: { total: 0 } })) },
    ),
  };
  const app = {
    getClient: () => client,
    getSigner: () => { throw new Error("unused"); },
    walletAddress: null,
    onRequireWallet: () => {},
    ensureSignedIn: async () => { signIns.push(1); },
  } as unknown as MedialaneApp;
  const view = render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MedialaneAppProvider value={app}>
        <AssetPage contract="0xc0" tokenId="1" />
      </MedialaneAppProvider>
    </SWRConfig>,
  );
  return { ...view, requests, signIns };
};

test("an asset whose collection is not on Medialane offers to add it, and a request asks for sign-in first", async () => {
  const { findByText, getByRole, requests, signIns } = renderAsset({ collection: null });
  await findByText("Add to Medialane");
  fireEvent.click(getByRole("button", { name: "Request" }));
  await findByText("Requested");
  expect(signIns).toEqual([1]);
  expect(requests).toEqual(["0xc0"]);
});

test("a failed request can be sent again", async () => {
  const { findByText, getByRole } = renderAsset({ collection: null, requestAdd: async () => { throw new Error("down"); } });
  await findByText("Add to Medialane");
  fireEvent.click(getByRole("button", { name: "Request" }));
  await findByText("Try again");
});

test("an asset missing from a collection that is on Medialane is not found, with no request and no waiting state", async () => {
  const { findByText, queryByText } = renderAsset({ collection: async () => ({ contractAddress: "0xc0", name: "Heroes" }) as ApiCollection });
  await findByText("Asset not found");
  await waitFor(() => expect(queryByText("Add to Medialane")).toBeNull());
  expect(queryByText(/Preparing/)).toBeNull();
});
