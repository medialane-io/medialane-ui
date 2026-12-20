import { afterEach, expect, test, mock } from "bun:test";

mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/", useRouter: () => ({ push: () => {} }) }));
mock.module("next/image", () => ({ default: ({ alt }: { alt?: string }) => <span data-alt={alt} /> }));
const { MotionGlobalConfig } = await import("framer-motion");
MotionGlobalConfig.skipAnimations = true;
globalThis.fetch = (async () => new Response(JSON.stringify({ data: { usd: {} } }))) as unknown as typeof fetch;

const { cleanup, fireEvent, render, waitFor } = await import("@testing-library/react");
const { SWRConfig } = await import("swr");
const { CollectionPage, canTransferCollectionOwnership } = await import("./collection-page.js");
const { MedialaneAppProvider } = await import("./medialane-app.js");
import type { ApiCollection, ApiToken } from "@medialane/sdk";
import type { CollectionPageSlots } from "./collection-page.js";
import type { MedialaneApp } from "./medialane-app.js";

afterEach(() => cleanup());

const collection = (over: Partial<ApiCollection> = {}) =>
  ({
    chain: "STARKNET", contractAddress: "0xc0", name: "Heroes", standard: "ERC721", service: "mip-erc721",
    owner: "0xowner", totalSupply: 2, holderCount: 1, floorPrice: null, totalVolume: null, collectionId: "7", createdAt: "2026-06-01",
    ...over,
  }) as unknown as ApiCollection;

const token = (id: string) =>
  ({ chain: "STARKNET", contractAddress: "0xc0", tokenId: id, standard: "ERC721", metadata: { name: `Hero ${id}`, image: null, attributes: [] } }) as unknown as ApiToken;

const slots: CollectionPageSlots = {
  useMarketActions: () => ({ buy: () => {}, offer: () => {}, dialogs: <div>app dialogs</div> }),
  useGatedContent: () => ({ status: "signed_out" }),
  ServiceAction: () => <div>app service action</div>,
};

const renderPage = (c: ApiCollection | null, tokens: ApiToken[], walletAddress: string | null) => {
  const client = {
    api: new Proxy(
      { collections: { get: async () => { if (!c) throw Object.assign(new Error("Not found"), { status: 404 }); return c; }, tokens: async () => ({ data: tokens, meta: { total: tokens.length } }), findProfile: async () => null } } as Record<string, unknown>,
      { get: (target, key: string) => target[key] ?? (async () => ({ data: [], meta: { total: 0 } })) },
    ),
  };
  const app = { getClient: () => client, getSigner: () => { throw new Error("unused"); }, walletAddress, onRequireWallet: () => {} } as unknown as MedialaneApp;
  return render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MedialaneAppProvider value={app}>
        <CollectionPage contract="0xc0" slots={slots} />
      </MedialaneAppProvider>
    </SWRConfig>,
  );
};

test("ownership transfer follows the v3 registry cutover", () => {
  expect(canTransferCollectionOwnership(collection())).toBe(true);
  expect(canTransferCollectionOwnership(collection({ createdAt: "2026-05-01" }))).toBe(false);
  expect(canTransferCollectionOwnership(collection({ standard: "ERC1155" }))).toBe(false);
});

test("a visitor sees the header, the items and the app's service action", async () => {
  const { getByText, queryByText } = renderPage(collection(), [token("1"), token("2")], null);
  await waitFor(() => expect(getByText("Hero 1")).toBeTruthy());
  expect(getByText("app service action")).toBeTruthy();
  expect(queryByText("Settings")).toBeNull();
  expect(queryByText("Transfer ownership")).toBeNull();
});

test("the owner of an empty collection gets the mint link and the transfer tool", async () => {
  const { getByText } = renderPage(collection(), [], "0xowner");
  await waitFor(() => expect(getByText("Create your first NFT")).toBeTruthy());
  expect(getByText("Transfer ownership")).toBeTruthy();
});

test("the header has no owner buttons and no contract address line", async () => {
  const c = collection({ standard: "ERC1155", service: "mip-erc1155" });
  const { getByText, queryByText, container } = renderPage(c, [token("1")], "0xowner");
  await waitFor(() => expect(getByText("Hero 1")).toBeTruthy());
  expect(queryByText("Mint editions")).toBeNull();
  expect(queryByText("Settings")).toBeNull();
  expect(container.textContent).not.toContain("0xc0");
  expect(getByText("by")).toBeTruthy();
});

test("the tab row holds the filters and a menu with explorer, share and report", async () => {
  const { getByText, getByRole, findByText } = renderPage(collection(), [token("1")], null);
  await waitFor(() => expect(getByText("Hero 1")).toBeTruthy());
  expect(getByRole("button", { name: /Filters/ })).toBeTruthy();
  const more = getByRole("button", { name: "More options" });
  fireEvent.pointerDown(more, { button: 0, pointerType: "mouse" });
  expect(await findByText("View on explorer")).toBeTruthy();
  expect(getByText("Share")).toBeTruthy();
  expect(getByText("Report")).toBeTruthy();
});

test("the owner's menu leads with a Collection settings link", async () => {
  const { getByText, getByRole, findByText } = renderPage(collection(), [token("1")], "0xowner");
  await waitFor(() => expect(getByText("Hero 1")).toBeTruthy());
  fireEvent.pointerDown(getByRole("button", { name: "More options" }), { button: 0, pointerType: "mouse" });
  const link = (await findByText("Collection settings")).closest("a");
  expect(link?.getAttribute("href")).toBe("/portfolio/collections/0xc0/settings");
  expect(getByText("View on explorer")).toBeTruthy();
});

test("visitors see no Collection settings link and no setup panel", async () => {
  const { getByText, getByRole, queryByText, findByText } = renderPage(collection(), [token("1")], null);
  await waitFor(() => expect(getByText("Hero 1")).toBeTruthy());
  fireEvent.pointerDown(getByRole("button", { name: "More options" }), { button: 0, pointerType: "mouse" });
  await findByText("View on explorer");
  expect(queryByText("Collection settings")).toBeNull();
  expect(queryByText("Set up your collection")).toBeNull();
});

// As the index returns them: the holder in balances, `owner` empty.
const owned = (id: string, owner: string) => ({ ...token(id), owner: null, balances: [{ owner, amount: "1" }] }) as unknown as ApiToken;

test("a certificate collection shows the certificate itself, then Overview, Certificates and Provenance tabs, with no market", async () => {
  const { getByText, getAllByText, queryByText, container } = renderPage(
    collection({ service: "certificate-emission", owner: "0xa11ce", name: "Gamer", symbol: "GMR", description: "For gamers who write.", totalSupply: 2 }),
    [owned("1", "0xa1"), owned("2", "0xb2")],
    null,
  );
  await waitFor(() => expect(getByText("Certificates (2)")).toBeTruthy());
  expect(Array.from(container.querySelectorAll('[role="tab"]')).map((tab) => tab.textContent)).toEqual(["Overview", "Certificates (2)", "Provenance"]);
  expect(container.querySelector('[role="tab"][data-state="active"]')?.textContent).toBe("Overview");
  expect(container.querySelector("[data-look=certificate]")).not.toBeNull();
  expect(getByText("Certificate")).toBeTruthy();
  expect(getByText("For gamers who write.")).toBeTruthy();
  expect(getAllByText("Issued by").length).toBeGreaterThan(0);
  expect(getByText("Immutable asset")).toBeTruthy();
  expect(getByText("app service action")).toBeTruthy();
  expect(getByText("Contract address")).toBeTruthy();
  expect(getByText("Symbol")).toBeTruthy();
  fireEvent.mouseDown(getByText("Certificates (2)"), { button: 0 });
  await waitFor(() => expect(container.querySelectorAll('a[href*="/asset/"]')).toHaveLength(2));
  const row = container.querySelector('a[href*="/asset/"]')!;
  expect(row.textContent).toContain("Hero 1");
  expect(row.textContent).toContain("#1");
  expect(row.textContent).toContain("0xa1");
  expect(queryByText(/^Market/)).toBeNull();
  expect(queryByText("Soulbound")).toBeNull();
});

test("a POP collection is labelled with its certificates' own type", async () => {
  const typed = { ...owned("1", "0xa1"), metadata: { name: "Hero 1", image: null, attributes: [], ipType: "Photography" } } as unknown as ApiToken;
  const { findByText, queryByText } = renderPage(collection({ service: "pop-protocol", owner: "0xa11ce" }), [typed], null);
  expect(await findByText("Photography")).toBeTruthy();
  expect(queryByText("Credential")).toBeNull();
});

test("a certificate collection no one has received yet says so", async () => {
  const { findByRole, findByText } = renderPage(collection({ service: "certificate-emission", owner: "0xa11ce", totalSupply: 0 }), [], null);
  fireEvent.mouseDown(await findByRole("tab", { name: "Certificates" }), { button: 0 });
  expect(await findByText("No recipients yet")).toBeTruthy();
});

test("other collections keep the header, the items and the market", async () => {
  const { getByText, container } = renderPage(collection(), [token("1")], null);
  await waitFor(() => expect(getByText("Hero 1")).toBeTruthy());
  expect(container.querySelector("[data-look=certificate]")).toBeNull();
  expect(getByText(/^Market/)).toBeTruthy();
});

test("a collection that is not on Medialane offers to add it instead of loading forever", async () => {
  const { findByText, queryByText } = renderPage(null, [], null);
  await findByText("Add to Medialane");
  expect(queryByText("Assets")).toBeNull();
});
