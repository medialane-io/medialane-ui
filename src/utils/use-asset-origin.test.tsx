import { afterEach, expect, test } from "bun:test";
import { cleanup, render, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import type { AssetOrigin, MedialaneClient } from "@medialane/sdk/starknet";
import { MedialaneAppProvider, type MedialaneApp } from "../components/medialane-app.js";
import { originKey, useAssetOrigin, useAssetOrigins } from "./use-asset-origin.js";

afterEach(() => cleanup());

const pad = (h: string) => "0x" + BigInt(h).toString(16).padStart(64, "0");
const originOf = (tokenId: string): AssetOrigin => ({
  family: "ip-nft", standard: "ERC721", creator: pad("0xabc"), createdAt: Number(tokenId),
  collection: { address: pad("0xc1"), name: "Kittens", symbol: "KAT" }, soulbound: false, window: null, license: null,
});

const batches: string[][] = [];
const singles: string[] = [];
const app: MedialaneApp = {
  getClient: () =>
    ({
      api: {
        chainReads: {
          assetOrigins: async (ids: { contract: string; tokenId: string }[]) => {
            batches.push(ids.map((i) => i.tokenId));
            return ids.map((i) => originOf(i.tokenId));
          },
          assetOrigin: async (_c: string, tokenId: string, opts?: { holder?: string }) => {
            singles.push(`${tokenId}|${opts?.holder ?? ""}`);
            return { origin: originOf(tokenId), arrival: opts?.holder ? { from: pad("0x0"), operator: null, at: 9, minted: true } : null };
          },
        },
      },
    }) as unknown as MedialaneClient,
  getSigner: () => { throw new Error("unused"); },
  walletAddress: null,
  onRequireWallet: () => {},
};

const tokens = (n: number) => Array.from({ length: n }, (_, i) => ({ contractAddress: "0xc1", tokenId: String(i + 1) }));

function Many({ list }: { list: { contractAddress: string; tokenId: string }[] }) {
  const { origins } = useAssetOrigins(list);
  return <p>{list.map((t) => origins.get(originKey(t))?.createdAt ?? "-").join(",")}</p>;
}

function One({ holder }: { holder?: string | null }) {
  const { origin, arrival } = useAssetOrigin({ contractAddress: "0xc1", tokenId: "7" }, { holder });
  return <p>{`${origin?.createdAt ?? "-"}|${arrival?.at ?? "-"}`}</p>;
}

const wrap = (node: React.ReactNode, cache = new Map()) => (
  <SWRConfig value={{ provider: () => cache }}>
    <MedialaneAppProvider value={app}>{node}</MedialaneAppProvider>
  </SWRConfig>
);

test("originKey normalizes the contract", () => {
  expect(originKey({ contractAddress: "0xC1", tokenId: "7" })).toBe(`${pad("0xc1")}:7`);
});

test("origins are fetched in one client call (the client splits requests) and returned by key", async () => {
  batches.length = 0;
  const r = render(wrap(<Many list={tokens(25)} />));
  await waitFor(() => expect(r.container.textContent).toBe(tokens(25).map((t) => t.tokenId).join(",")));
  expect(batches.map((b) => b.length)).toEqual([25]);
});

test("loading a second page only fetches the new chunk", async () => {
  batches.length = 0;
  const cache = new Map();
  const r = render(wrap(<Many list={tokens(20)} />, cache));
  await waitFor(() => expect(batches.length).toBe(1));
  r.rerender(wrap(<Many list={tokens(40)} />, cache));
  await waitFor(() => expect(r.container.textContent?.endsWith(",40")).toBe(true));
  expect(batches.map((b) => b[0])).toEqual(["1", "21"]);
});

test("one asset: the holder adds the arrival and is part of the key", async () => {
  singles.length = 0;
  const cache = new Map();
  const r = render(wrap(<One holder={null} />, cache));
  await waitFor(() => expect(r.container.textContent).toBe("7|-"));
  r.rerender(wrap(<One holder="0xaa" />, cache));
  await waitFor(() => expect(r.container.textContent).toBe("7|9"));
  expect(singles).toEqual(["7|", "7|0xaa"]);
});
