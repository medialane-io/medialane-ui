import { afterEach, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import { hash } from "starknet";
import type { MedialaneClient } from "@medialane/sdk/starknet";
import { MedialaneAppProvider, type MedialaneApp } from "../medialane-app.js";

const replaced: string[] = [];
mock.module("next/image", () => ({ default: ({ alt }: { alt?: string }) => <span data-alt={alt} /> }));
mock.module("../../utils/media-wallet/confetti.js", () => ({ fireConfetti: () => {} }));
mock.module("next/navigation", () => ({ useRouter: () => ({ push: () => {}, replace: (href: string) => { replaced.push(href); }, back: () => {} }), usePathname: () => "/", useSearchParams: () => new URLSearchParams() }));

const { RemixMint } = await import("./remix-mint.js");

afterEach(() => { cleanup(); replaced.length = 0; });

const ME = "0x00000000000000000000000000000000000000000000000000000000000000aa";
const OTHER = "0x00000000000000000000000000000000000000000000000000000000000000bb";
const PARENT = "0x00000000000000000000000000000000000000000000000000000000000000d1";
const MINE = "0x00000000000000000000000000000000000000000000000000000000000000c5";

function setup(parent: { owner: string; derivatives: string }, { failLinks = 0 } = {}) {
  const intents: Record<string, unknown>[] = [];
  const confirmed: Record<string, unknown>[] = [];
  const uploads: { attributes: { trait_type: string; value: string }[] }[] = [];
  const client = {
    provider: { getTransactionReceipt: async () => ({ execution_status: "SUCCEEDED", events: [{ from_address: MINE, keys: [hash.getSelectorFromName("IPMinted"), "0x9", "0x0"], data: [] }] }) },
    createIntent: async (_kind: string, params: Record<string, unknown>) => { intents.push(params); return { id: "i1", requiresSignature: false, calls: [{}] }; },
    api: {
      tokens: {
        get: async () => ({ owner: parent.owner, metadata: { name: "Original", image: null, description: null, attributes: [{ trait_type: "Derivatives", value: parent.derivatives }] } }),
        balance: async () => ({ amount: parent.owner === ME ? "1" : "0" }),
      },
      collections: {
        get: async () => ({ service: "mip-erc721" }),
        list: async () => ({ data: [{ collectionId: "3", contractAddress: MINE, name: "My art", service: "mip-erc721", standard: "ERC721" }] }),
      },
      metadata: { upload: async (file: (typeof uploads)[number]) => { uploads.push(file); return { data: { url: "ipfs://remix" } }; }, signedUrl: async () => { throw new Error("Storage limit reached"); } },
      intents: {
        syncTransaction: async () => ({ pending: false }),
      },
      remix: { confirmSelf: async (body: Record<string, unknown>) => { if (failLinks-- > 0) throw new Error("offline"); confirmed.push(body); return {}; } },
      rewards: { config: async () => ({ actions: [], levels: [] }) },
    },
  } as unknown as MedialaneClient;
  const app = {
    getClient: () => client,
    getSigner: () => ({ address: ME, execute: async () => ({ txHash: "0xabc" }), signTypedData: async () => [] }),
    walletAddress: ME,
    onRequireWallet: () => {},
  } as MedialaneApp;
  const view = render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MedialaneAppProvider value={app}>
        <RemixMint contract={PARENT} tokenId="1" />
      </MedialaneAppProvider>
    </SWRConfig>,
  );
  return { view, intents, confirmed, uploads };
}

test("the owner mints a remix and it is registered against its parent", async () => {
  const { view, intents, confirmed } = setup({ owner: ME, derivatives: "Not Allowed" });
  await waitFor(() => expect(view.getByText("Create remix")).toBeTruthy());
  await waitFor(() => expect((view.getByPlaceholderText("Remix of Original") as HTMLInputElement).value).toBe("Remix of Original"));
  await waitFor(() => expect(view.getAllByText("My art").length).toBeGreaterThan(0));
  fireEvent.click(view.getByText("Create remix"));
  await waitFor(() => expect(view.getByText("View remix")).toBeTruthy());
  expect(intents[0]).toMatchObject({ owner: ME, collectionId: "3", recipient: ME, tokenUri: "ipfs://remix", royaltyBps: 0 });
  expect(confirmed[0]).toMatchObject({ originalContract: PARENT, originalTokenId: "1", remixContract: MINE, remixTokenId: "9", txHash: "0xabc" });
  expect(view.getByText("View remix").closest("a")?.getAttribute("href")).toBe(`/asset/starknet/${MINE}/9`);
});

test("someone who may not remix directly is sent back to the asset", async () => {
  setup({ owner: OTHER, derivatives: "Not Allowed" });
  await waitFor(() => expect(replaced).toEqual([`/asset/starknet/${PARENT}/1`]));
});

function failingUploads() {
  (globalThis as { URL: typeof URL }).URL.createObjectURL = () => "blob:preview";
  (globalThis as { URL: typeof URL }).URL.revokeObjectURL = () => {};
  return { signedUrl: async () => { throw new Error("Storage limit reached"); } };
}

const pickImage = (view: { container: HTMLElement }) =>
  fireEvent.change(view.container.querySelector('input[type="file"]')!, { target: { files: [new File(["x"], "cover.png", { type: "image/png" })] } });

test("a remix does not fall back to the original art when the new art failed to upload", async () => {
  failingUploads();
  const { view, intents } = setup({ owner: ME, derivatives: "Not Allowed" });
  await waitFor(() => expect(view.getAllByText("My art").length).toBeGreaterThan(0));
  pickImage(view);
  await waitFor(() => expect(view.getByRole("alert").textContent).toBe("Image upload failed: Storage limit reached"));
  fireEvent.click(view.getByText("Create remix"));
  await new Promise((r) => setTimeout(r, 30));
  expect(intents).toEqual([]);
  expect(document.activeElement?.getAttribute("data-status")).toBe("failed");
});

test("when linking to the original fails, trying again links the same remix", async () => {
  const { view, intents, confirmed } = setup({ owner: ME, derivatives: "Not Allowed" }, { failLinks: 1 });
  await waitFor(() => expect((view.getByPlaceholderText("Remix of Original") as HTMLInputElement).value).toBe("Remix of Original"));
  await waitFor(() => expect(view.getAllByText("My art").length).toBeGreaterThan(0));
  fireEvent.click(view.getByText("Create remix"));
  await waitFor(() => expect(view.getByText("Try again")).toBeTruthy());
  fireEvent.click(view.getByText("Try again"));
  await waitFor(() => expect(view.getByRole("status").textContent).toBe("The remix is created. Press again to link it to the original."));
  fireEvent.click(view.getByText("Create remix"));
  await waitFor(() => expect(view.getByText("View remix")).toBeTruthy());
  expect(intents).toHaveLength(1);
  expect(confirmed).toHaveLength(1);
  expect(confirmed[0]).toMatchObject({ remixTokenId: "9", txHash: "0xabc" });
});

test("a remix records every license term and carries its royalty", async () => {
  const { view, intents, uploads } = setup({ owner: ME, derivatives: "Not Allowed" });
  await waitFor(() => expect((view.getByPlaceholderText("Remix of Original") as HTMLInputElement).value).toBe("Remix of Original"));
  await waitFor(() => expect(view.getAllByText("My art").length).toBeGreaterThan(0));
  fireEvent.click(view.getByText("Advanced options"));
  fireEvent.change(view.getByLabelText("Royalty % (0–50)"), { target: { value: "60" } });
  fireEvent.click(view.getByText("Create remix"));
  expect(view.getByRole("alert").textContent).toBe("Royalty must be between 0 and 50.");
  fireEvent.change(view.getByLabelText("Royalty % (0–50)"), { target: { value: "7.5" } });
  fireEvent.click(view.getByText("Create remix"));
  await waitFor(() => expect(view.getByText("View remix")).toBeTruthy());
  expect(intents[0]).toMatchObject({ royaltyBps: 750 });
  const terms = Object.fromEntries(uploads[0]!.attributes.map((a) => [a.trait_type, a.value]));
  expect(terms).toMatchObject({
    License: "CC BY-SA", "Commercial Use": "Yes", Derivatives: "Share-Alike", Attribution: "Required",
    Territory: "Worldwide", "AI Policy": "Allowed", Royalty: "7.5%", "Parent Contract": PARENT, "Parent Token ID": "1",
  });
});
