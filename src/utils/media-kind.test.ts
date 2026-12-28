import { expect, test } from "bun:test";
import { detectMediaKind } from "./media-kind.js";

test("media types map to a kind, and unknown types are refused", () => {
  expect(detectMediaKind("image/png")).toBe("image");
  expect(detectMediaKind("audio/mpeg")).toBe("audio");
  expect(detectMediaKind("video/mp4")).toBe("video");
  expect(detectMediaKind("application/pdf")).toBe("document");
  expect(detectMediaKind("application/x-msdownload")).toBeNull();
  expect(detectMediaKind("image/tiff")).toBeNull();
});
