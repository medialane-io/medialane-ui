import { expect, test } from "bun:test";
import { act, renderHook } from "@testing-library/react";
import type { MedialaneClient } from "@medialane/sdk/starknet";
import type { TransactionPhase } from "./use-transaction.js";
import { useSentOnce } from "./use-sent-once.js";

function setup() {
  let status = "SUCCEEDED";
  let sends = 0;
  const provider = { getTransactionReceipt: async () => ({ execution_status: status, events: [] }) } as unknown as MedialaneClient["provider"];
  const send = async () => ({ txHash: `0x${++sends}` });
  const view = renderHook(({ phase }: { phase: TransactionPhase }) => useSentOnce(phase), { initialProps: { phase: "idle" as TransactionPhase } });
  return {
    view,
    run: (key: string) => act(async () => void (await view.result.current.sendOnce(provider, key, send).catch(() => {}))),
    sends: () => sends,
    revert: (on: boolean) => { status = on ? "REVERTED" : "SUCCEEDED"; },
  };
}

test("the same work is sent once until the whole action succeeds", async () => {
  const { view, run, sends } = setup();
  await run("a");
  await run("a");
  expect(sends()).toBe(1);
  expect(view.result.current.finishKey).toBe("a");
  view.rerender({ phase: "success" });
  expect(view.result.current.finishKey).toBeNull();
  await run("a");
  expect(sends()).toBe(2);
});

test("a reverted transaction is sent again", async () => {
  const { view, run, sends, revert } = setup();
  revert(true);
  await run("a");
  expect(view.result.current.finishKey).toBeNull();
  revert(false);
  await run("a");
  expect(sends()).toBe(2);
});
