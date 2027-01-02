import { expect, test } from "bun:test";
import qrcode from "qrcode-generator";
import { parsePassportCode } from "@medialane/sdk/starknet";
import { decodeQr } from "./qr-decode.js";

const ADDRESS = "0x04a1c2d3e4f5061728394a5b6c7d8e9f0a1b2c3d4e5f60718293a4b5c6d77c2e";

/** The code as a camera would see it: dark modules on white, with a margin. */
function picture(text: string, cell = 5, margin = 30) {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const size = qr.getModuleCount() * cell + margin * 2;
  const pixels = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const row = Math.floor((y - margin) / cell);
      const col = Math.floor((x - margin) / cell);
      if (row < 0 || col < 0 || row >= qr.getModuleCount() || col >= qr.getModuleCount() || !qr.isDark(row, col)) continue;
      pixels.fill(0, (y * size + x) * 4, (y * size + x) * 4 + 3);
    }
  }
  return { pixels, size };
}

test("the code a person shows is read back as their address", () => {
  const { pixels, size } = picture(ADDRESS);
  expect(parsePassportCode(decodeQr(pixels, size, size)!)).toBe(ADDRESS);
});

test("a picture without a code is null", () => {
  expect(decodeQr(new Uint8ClampedArray(200 * 200 * 4).fill(255), 200, 200)).toBeNull();
});
