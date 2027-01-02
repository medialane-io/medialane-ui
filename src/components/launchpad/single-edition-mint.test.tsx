import { afterAll, afterEach, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import { hash } from "starknet";
import type { MedialaneClient } from "@medialane/sdk/starknet";
import { MedialaneAppProvider, type MedialaneApp } from "../medialane-app.js";

mock.module("next/image", () => ({ default: ({ alt }: { alt?: string }) => <span data-alt={alt} /> }));
mock.module("../../utils/media-wallet/confetti.js", () => ({ fireConfetti: () => {} }));
mock.module("next/navigation", () => ({ useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }), usePathname: () => "/", useSearchParams: () => new URLSearchParams() }));
(globalThis as { URL: typeof URL }).URL.createObjectURL = () => "blob:preview";
(globalThis as { URL: typeof URL }).URL.revokeObjectURL = () => {};
const originalFetch = global.fetch;
global.fetch = (async () => ({ ok: true, json: async () => ({ data: { cid: "bafyimg" } }) }) as Response) as unknown as typeof fetch;
afterAll(() => { global.fetch = originalFetch; });

const { SingleEditionMint } = await import("./single-edition-mint.js");

afterEach(() => cleanup());

const OWNER = "0x00000000000000000000000000000000000000000000000000000000000000aa";
const CONTRACT = "0x00000000000000000000000000000000000000000000000000000000000000c5";

function setup(collections: unknown[], metadata: Record<string, unknown> = {}) {
  const intents: Record<string, unknown>[] = [];
  const client = {
    provider: { getTransactionReceipt: async () => ({ execution_status: "SUCCEEDED", events: [{ from_address: CONTRACT, keys: [hash.getSelectorFromName("IPMinted"), "0x9", "0x0"], data: [] }] }) },
    createIntent: async (_kind: string, params: Record<string, unknown>) => { intents.push(params); return { id: "i1", requiresSignature: false, calls: [{}] }; },
    api: {
      collections: { list: async () => ({ data: collections }) },
      metadata: { signedUrl: async () => ({ data: { url: "https://upload.example/signed" } }), upload: async () => ({ data: { url: "ipfs://meta" } }), ...metadata },
      intents: {
        syncTransaction: async () => ({ pending: false }),
      },
      rewards: { config: async () => ({ actions: [], levels: [] }) },
    },
  } as unknown as MedialaneClient;
  const app = {
    getClient: () => client,
    getSigner: () => ({ address: OWNER, execute: async () => ({ txHash: "0xabc" }), signTypedData: async () => [] }),
    walletAddress: OWNER,
    onRequireWallet: () => {},
  } as MedialaneApp;
  const view = render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MedialaneAppProvider value={app}>
        <SingleEditionMint />
      </MedialaneAppProvider>
    </SWRConfig>,
  );
  return { view, intents };
}

const COLLECTION = { collectionId: "3", contractAddress: CONTRACT, name: "Art", service: "mip-erc721", totalSupply: 2, image: null };

test("someone with no collection is invited to create one first", async () => {
  const { view } = setup([]);
  await waitFor(() => expect(view.getByText("Create first collection")).toBeTruthy());
  expect(view.getByText("New collections appear within a minute.")).toBeTruthy();
});

test("a work is minted into the chosen collection and links to the new asset", async () => {
  const { view, intents } = setup([COLLECTION]);
  await waitFor(() => expect(view.getAllByText("Art").length).toBeGreaterThan(0));
  fireEvent.change(view.container.querySelector('input[type="file"]')!, { target: { files: [new File(["x"], "cover.png", { type: "image/png" })] } });
  await waitFor(() => expect(view.getByText("✓ Uploaded")).toBeTruthy());
  fireEvent.change(view.getByPlaceholderText("The title of this digital asset"), { target: { value: "Starry Night" } });
  fireEvent.submit(view.container.querySelector("form")!);
  await waitFor(() => expect(view.getByText("NFT created")).toBeTruthy());
  expect(intents[0]).toMatchObject({ owner: OWNER, collectionId: "3", recipient: OWNER, tokenUri: "ipfs://meta", royaltyBps: 0 });
  expect(view.getByText("View NFT").closest("a")?.getAttribute("href")).toBe(`/asset/starknet/${CONTRACT}/9`);
});

const OTHER_CONTRACT = "0x00000000000000000000000000000000000000000000000000000000000000d7";
const OTHER = { collectionId: "4", contractAddress: OTHER_CONTRACT, name: "Drums", service: "mip-erc721", totalSupply: 6, image: null };
const linkInput = (view: ReturnType<typeof setup>["view"]) => view.container.querySelector('input[name="link"]') as HTMLInputElement;
const choose = (view: ReturnType<typeof setup>["view"], name: string) => {
  fireEvent.click(view.getByText("Change").closest("button")!);
  fireEvent.click(view.getByText(name, { selector: "p.font-medium" }).closest("button")!);
};

test("the external link follows the collection while it is untouched", async () => {
  const { view } = setup([COLLECTION, OTHER]);
  await waitFor(() => expect(linkInput(view).value).toContain(CONTRACT));
  choose(view, "Drums");
  await waitFor(() => expect(linkInput(view).value).toContain(OTHER_CONTRACT));
  expect(linkInput(view).value).not.toContain(CONTRACT);
});

test("a link the person typed is kept when the collection changes", async () => {
  const { view } = setup([COLLECTION, OTHER]);
  await waitFor(() => expect(linkInput(view).value).toContain(CONTRACT));
  fireEvent.change(linkInput(view), { target: { value: "https://example.com/work" } });
  choose(view, "Drums");
  await waitFor(() => expect(view.getAllByText("Drums").length).toBeGreaterThan(0));
  expect(linkInput(view).value).toBe("https://example.com/work");
});

test("a failed picture shows at once and nothing is minted without it", async () => {
  const { view, intents } = setup([COLLECTION], { signedUrl: async () => { throw new Error("Storage limit reached"); } });
  await waitFor(() => expect(view.getAllByText("Art").length).toBeGreaterThan(0));
  fireEvent.change(view.container.querySelector('input[type="file"]')!, { target: { files: [new File(["x"], "cover.png", { type: "image/png" })] } });
  await waitFor(() => expect(view.getByRole("alert").textContent).toBe("Image upload failed: Storage limit reached"));
  fireEvent.change(view.getByPlaceholderText("The title of this digital asset"), { target: { value: "Starry Night" } });
  fireEvent.submit(view.container.querySelector("form")!);
  await waitFor(() => expect(document.activeElement?.getAttribute("data-status")).toBe("failed"));
  expect(intents).toEqual([]);
});

test("the form asks for the collection, the name, the description, the content type, then the image", async () => {
  const { view } = setup([COLLECTION]);
  await waitFor(() => expect(linkInput(view).value).toContain(CONTRACT));
  const text = view.container.querySelector("form")!.textContent!;
  const order = ["Collection", "Name", "Description", "Content type", "Cover image", "Link", "License terms", "More details"].map((label) => text.indexOf(label));
  expect(order).not.toContain(-1);
  expect(order).toEqual([...order].sort((a, b) => a - b));
});
