import { expect, test } from "bun:test";
import { renderHook } from "@testing-library/react";
import { useDialogClose } from "./use-dialog-close.js";
import type { TransactionPhase } from "./use-transaction.js";

function closeIn(phase: TransactionPhase, how: "button" | "dismiss" | "open") {
  const log: string[] = [];
  const { result } = renderHook(() => useDialogClose({ phase, onClose: () => log.push("close"), onSuccess: () => log.push("success") }));
  if (how === "button") result.current.close();
  else result.current.onOpenChange(how === "open");
  return log;
}

for (const how of ["button", "dismiss"] as const) {
  test(`${how}: stays open while the transaction runs`, () => {
    for (const phase of ["preparing", "submitting", "confirming"] as const) expect(closeIn(phase, how)).toEqual([]);
  });

  test(`${how}: closes before sending and after a failure, without reporting success`, () => {
    for (const phase of ["idle", "error"] as const) expect(closeIn(phase, how)).toEqual(["close"]);
  });

  test(`${how}: closes after success, then reports it once`, () => {
    expect(closeIn("success", how)).toEqual(["close", "success"]);
  });
}

test("opening is not closing", () => {
  expect(closeIn("success", "open")).toEqual([]);
});
