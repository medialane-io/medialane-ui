import { expect, test } from "bun:test";
import { completePassportHolders, readPassportLive } from "./use-passports.js";

const addr = (n: number) => "0x" + n.toString(16).padStart(64, "0");
const [PASSPORT, RIO, SP, ANA] = [1, 2, 3, 4].map(addr) as [string, string, string, string];

test("what the contract says about one person", async () => {
  const answers: Record<string, string[]> = {
    [`${PASSPORT}:creator`]: ["0x9"], [`${PASSPORT}:goal`]: ["0x5"], [`${PASSPORT}:collections`]: ["0x2", RIO, SP],
    [`${PASSPORT}:balanceOf`]: ["0x1", "0x0"], [`${RIO}:balanceOf`]: ["0x0", "0x0"], [`${SP}:balanceOf`]: ["0x4", "0x0"], [`${PASSPORT}:is_complete`]: ["0x0"],
  };
  const provider = { callContract: async (c: { contractAddress: string; entrypoint: string }) => answers[`${c.contractAddress}:${c.entrypoint}`]! };
  expect(await readPassportLive(provider as never, PASSPORT, ANA)).toEqual({ goal: 5, collections: [RIO, SP], held: [0, 4], hasPassport: true, complete: false });
});

test("the complete list reads every page and keeps only who the contract confirms", async () => {
  const people = Array.from({ length: 130 }, (_, i) => addr(1000 + i));
  const pages: number[] = [];
  const client = {
    api: {
      passports: {
        holders: async (_: string, { page, limit }: { page: number; limit: number }) => {
          pages.push(page);
          return { data: people.slice((page - 1) * limit, page * limit).map((address) => ({ address, tokenId: "1" })), meta: { page, limit, total: people.length } };
        },
      },
    },
    provider: { callContract: async ({ calldata }: { calldata: string[] }) => [BigInt(calldata[0]!) % 2n === 0n ? "0x1" : "0x0"] },
  };
  const complete = await completePassportHolders(client as never, PASSPORT);
  expect(pages).toEqual([1, 2]);
  expect(complete).toEqual(people.filter((p) => BigInt(p) % 2n === 0n));
});
