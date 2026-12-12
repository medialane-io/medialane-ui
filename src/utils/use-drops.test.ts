import { describe, expect, test } from "bun:test";
import { readDropFile, readDropState } from "./use-drops.js";

const DROP = { organizer: "0x1", startTime: 0, endTime: 0, price: 5n, paymentToken: "0x2", maxPerWallet: 1n, allowlistRoot: "0x0", maxSupply: 10n, totalMinted: 0n };

function deps(drop: typeof DROP | null) {
  const chainCalls: string[] = [];
  const provider = {
    callContract: async ({ entrypoint }: { entrypoint: string }) => {
      chainCalls.push(entrypoint);
      return ["0x3", "0x0"];
    },
  };
  const client = { api: { chainReads: { dropState: async () => drop } }, provider } as never;
  return { client, chainCalls };
}

describe("drop state", () => {
  test("a visitor reads the drop's terms from the backend and nothing from chain", async () => {
    const { client, chainCalls } = deps(DROP);
    expect(await readDropState(client, "0xd", null)).toEqual({ drop: DROP, claimed: null, balance: null });
    expect(chainCalls).toEqual([]);
  });

  test("a wallet also reads its own claims and balance", async () => {
    const { client, chainCalls } = deps(DROP);
    const state = await readDropState(client, "0xd", "0x9");
    expect(state.claimed).toBe(3n);
    expect(state.balance).toBe(3n);
    expect(chainCalls.sort()).toEqual(["balanceOf", "claimed_by"]);
  });

  test("a drop the backend cannot read is an error", async () => {
    const { client } = deps(null);
    await expect(readDropState(client, "0xd", null)).rejects.toThrow();
  });
});

describe("drop files", () => {
  const gateways = (answers: Record<string, unknown>) => {
    const asked: string[] = [];
    const fetchImpl = (async (url: string) => {
      asked.push(url);
      const host = new URL(url).host;
      return host in answers ? Response.json(answers[host]) : new Response("down", { status: 502 });
    }) as unknown as typeof fetch;
    return { asked, fetchImpl };
  };

  test("a drop file is read straight from IPFS, without the backend", async () => {
    const { asked, fetchImpl } = gateways({ "gateway.pinata.cloud": { drop_kind: "collection" } });
    expect<unknown>(await readDropFile("ipfs://bafy/collection.json", fetchImpl)).toEqual({ drop_kind: "collection" });
    expect(asked).toEqual(["https://gateway.pinata.cloud/ipfs/bafy/collection.json"]);
  });

  test("when a gateway fails the next one is tried, and nothing found reads as no file", async () => {
    const next = gateways({ "ipfs.filebase.io": { image: "ipfs://img" } });
    expect<unknown>(await readDropFile("ipfs://bafy/1", next.fetchImpl)).toEqual({ image: "ipfs://img" });
    expect(next.asked.length).toBe(2);
    expect<unknown>(await readDropFile("ipfs://bafy/1", gateways({}).fetchImpl)).toBeNull();
  });
});
