import { afterEach, expect, mock, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import type { DropOnchain } from "@medialane/sdk/starknet";

const onchain: DropOnchain = {
  organizer: "0x1", startTime: 0, endTime: 0, price: 0n, paymentToken: "0x0",
  maxPerWallet: 0n, allowlistRoot: "0x0", maxSupply: 100n, totalMinted: 10n,
};

let fresh: { drop: DropOnchain; claimed: bigint; balance: bigint } | undefined;
let reads = 0;

mock.module("next/image", () => ({ default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} /> }));
mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/", useRouter: () => ({ push: () => {}, back: () => {} }) }));
mock.module("../../../utils/use-drops.js", () => ({
  useDrop: () => ({ drop: { name: "Neon", baseUri: "ipfs://base/", description: "", image: "https://cdn.test/cover.png" }, isLoading: false }),
  useDropChain: () => ({ drop: onchain, claimed: 0n, balance: 0n, mutate: async () => (reads++, fresh) }),
  useDropMints: () => ({ mints: [], mutate: async () => {} }),
  useDropFee: () => 0,
  useDropFile: (_base: string | null, name: string) => (name === "1" ? { image: "https://cdn.test/token-1.png" } : null),
}));
mock.module("../../../utils/use-collections.js", () => ({ useCollectionTokens: () => ({ tokens: [] }) }));

const { DropPage } = await import("./drop-page.js");
const { MedialaneAppProvider } = await import("../../medialane-app.js");

afterEach(() => cleanup());

test("the drop page has no fixed elements and one mint button", () => {
  const view = render(
    <MedialaneAppProvider value={{ getClient: () => ({ api: {} }) as never, getSigner: () => { throw new Error("not used"); }, walletAddress: null, onRequireWallet: () => {} }}>
      <DropPage contract="0x2" />
    </MedialaneAppProvider>,
  );
  expect(view.container.querySelector(".fixed")).toBeNull();
  expect(view.getAllByRole("button", { name: "Sign in to mint" })).toHaveLength(1);
});

test("the main image is the collection's feature image, not token #1", () => {
  const view = render(
    <MedialaneAppProvider value={{ getClient: () => ({ api: {} }) as never, getSigner: () => { throw new Error("not used"); }, walletAddress: null, onRequireWallet: () => {} }}>
      <DropPage contract="0x2" />
    </MedialaneAppProvider>,
  );
  const src = view.getByAltText("Neon").getAttribute("src") ?? "";
  expect(src).toContain("cover.png");
  expect(src).not.toContain("token-1");
});

function signedIn() {
  return render(
    <MedialaneAppProvider value={{ getClient: () => ({ api: {} }) as never, getSigner: () => { throw new Error("not used"); }, walletAddress: "0x9", onRequireWallet: () => {} }}>
      <DropPage contract="0x2" />
    </MedialaneAppProvider>,
  );
}

async function pressMint(view: ReturnType<typeof render>) {
  await act(async () => {
    fireEvent.click(view.getByRole("button", { name: /Mint/ }));
  });
}

test("pressing mint reads the drop from chain again before the mint opens", async () => {
  fresh = { drop: onchain, claimed: 0n, balance: 0n };
  reads = 0;
  const view = signedIn();
  await pressMint(view);
  expect(reads).toBe(1);
  expect(view.queryByRole("dialog")).not.toBeNull();
});

test("the mint does not open when the fresh read shows the drop sold out", async () => {
  fresh = { drop: { ...onchain, totalMinted: 100n }, claimed: 0n, balance: 0n };
  reads = 0;
  const view = signedIn();
  await pressMint(view);
  expect(reads).toBe(1);
  expect(view.queryByRole("dialog")).toBeNull();
});
