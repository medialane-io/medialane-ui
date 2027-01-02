import jsQR from "jsqr";

/** The text in a QR code somewhere in the picture, or null without one. */
export function decodeQr(pixels: Uint8ClampedArray, width: number, height: number): string | null {
  return jsQR(pixels, width, height, { inversionAttempts: "dontInvert" })?.data || null;
}
