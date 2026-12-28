import { expect, test } from "bun:test";
import { act, renderHook } from "@testing-library/react";
import { useState } from "react";
import { useSuggestion } from "./use-suggestion.js";

function setup(initial = "") {
  return renderHook(
    ({ suggestion }: { suggestion: string }) => {
      const [value, setValue] = useState(initial);
      useSuggestion(value, suggestion, setValue);
      return { value, setValue };
    },
    { initialProps: { suggestion: "" } },
  );
}

test("the suggestion follows its source until the field is edited", () => {
  const view = setup();
  view.rerender({ suggestion: "RIO" });
  expect(view.result.current.value).toBe("RIO");
  view.rerender({ suggestion: "RIOS" });
  expect(view.result.current.value).toBe("RIOS");
  act(() => view.result.current.setValue("MINE"));
  view.rerender({ suggestion: "RIOSUL" });
  expect(view.result.current.value).toBe("MINE");
});

test("a cleared field stays clear until the source changes", () => {
  const view = setup();
  view.rerender({ suggestion: "RIO" });
  act(() => view.result.current.setValue(""));
  view.rerender({ suggestion: "RIO" });
  expect(view.result.current.value).toBe("");
});
