import { afterEach, expect, test } from "bun:test";
import { act, cleanup, renderHook } from "@testing-library/react";
import { WALLET_TOKENS } from "../../utils/media-wallet/wallet-tokens.js";
import { useWalletNavigation, useWalletStack } from "./navigation.js";

afterEach(() => cleanup());

const token = WALLET_TOKENS[0];

function opened(...views: Parameters<ReturnType<typeof useWalletStack>["show"]>) {
  const { result } = renderHook(() => useWalletStack());
  act(() => result.current.show(...views));
  return { now: () => result.current, act: (run: (stack: ReturnType<typeof useWalletStack>) => void) => act(() => run(result.current)) };
}

test("it opens on Home", () => {
  const stack = opened();
  expect(stack.now().open).toBe(true);
  expect(stack.now().navigation.view).toEqual({ name: "home" });
});

test("Back returns to the screen it was opened from", () => {
  const stack = opened();
  stack.act((s) => s.navigation.push({ name: "token", token }));
  stack.act((s) => s.navigation.push({ name: "activity" }));
  stack.act((s) => s.navigation.back());
  expect(stack.now().navigation.view).toEqual({ name: "token", token });
});

test("Back from a screen opened directly shows Home, and stops there", () => {
  const stack = opened({ name: "send" });
  stack.act((s) => s.navigation.back());
  expect(stack.now().navigation.view).toEqual({ name: "home" });
  stack.act((s) => s.navigation.back());
  expect(stack.now().navigation.view).toEqual({ name: "home" });
});

test("going to Home leaves nothing behind it", () => {
  const stack = opened({ name: "token", token });
  stack.act((s) => s.navigation.push({ name: "home", autoOpenFundAccount: true }));
  expect(stack.now().navigation.view).toEqual({ name: "home", autoOpenFundAccount: true });
  stack.act((s) => s.navigation.back());
  expect(stack.now().navigation.view).toEqual({ name: "home", autoOpenFundAccount: true });
});

test("reset puts one screen on top of Home", () => {
  const stack = opened({ name: "send" });
  stack.act((s) => s.navigation.reset({ name: "activity" }));
  expect(stack.now().navigation.view).toEqual({ name: "activity" });
  stack.act((s) => s.navigation.back());
  expect(stack.now().navigation.view).toEqual({ name: "home" });
});

test("opening the same screen again starts it fresh", () => {
  const stack = opened({ name: "send" });
  const before = stack.now().navigation.viewKey;
  stack.act((s) => s.show({ name: "send" }));
  expect(stack.now().navigation.viewKey).not.toBe(before);
});

test("while busy it stays open on the same screen", () => {
  const stack = opened({ name: "send" });
  stack.act((s) => s.navigation.setBusy(true));
  stack.act((s) => { s.show({ name: "activity" }); s.navigation.close(); });
  expect(stack.now().open).toBe(true);
  expect(stack.now().navigation.view).toEqual({ name: "send" });
  stack.act((s) => s.navigation.setBusy(false));
  stack.act((s) => s.navigation.close());
  expect(stack.now().open).toBe(false);
});

test("outside the wallet there is no navigation", () => {
  expect(() => renderHook(() => useWalletNavigation())).toThrow("useWalletNavigation must be used inside MediaWalletOverlay");
});
