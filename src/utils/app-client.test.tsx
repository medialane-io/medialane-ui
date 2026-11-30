import { afterEach, expect, test } from "bun:test";
import { renderHook } from "@testing-library/react";
import { appApiKey, appBackendUrl, createAppClient, medialaneConfig } from "./app-client.js";
import { DURATION_OPTIONS, useDurationOptions } from "./duration-options.js";

const env = { ...process.env };
afterEach(() => {
  process.env = { ...env };
});

function onServer<T>(run: () => T): T {
  const g = globalThis as { window?: unknown };
  const saved = g.window;
  delete g.window;
  try {
    return run();
  } finally {
    g.window = saved;
  }
}

test("in the browser the backend is the app's own proxy and there is no API key", () => {
  process.env.MEDIALANE_API_KEY = "secret";
  expect(appBackendUrl()).toBe(`${location.origin}/api/proxy`);
  expect(appApiKey()).toBe("");
});

test("on the server the backend and API key come from the environment", () => {
  process.env.NEXT_PUBLIC_MEDIALANE_BACKEND_URL = "https://api.example.test";
  process.env.MEDIALANE_API_KEY = "secret";
  expect(onServer(appBackendUrl)).toBe("https://api.example.test");
  expect(onServer(appApiKey)).toBe("secret");
  delete process.env.NEXT_PUBLIC_MEDIALANE_BACKEND_URL;
  expect(onServer(appBackendUrl)).toBe("http://localhost:3001");
});

test("the app client is created once and charges the marketplace fee", () => {
  const getClient = createAppClient();
  expect(getClient()).toBe(getClient());
  expect(medialaneConfig().feeConfig).toEqual({ enabled: true });
});

test("listing durations run from a day to two years and translate", () => {
  expect(DURATION_OPTIONS.map((o) => o.seconds)).toEqual([86400, 604800, 2592000, 15552000, 31536000, 63072000]);
  const { result } = renderHook(() => useDurationOptions());
  expect(result.current[0]).toEqual({ label: "1 Day", seconds: 86400 });
});
