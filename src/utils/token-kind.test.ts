import { expect, test } from "bun:test";
import type { ApiToken } from "@medialane/sdk";
import { certificateLabel, isSoulbound, tokenKind } from "./token-kind.js";

const token = (service?: string | null, standard = "ERC721") =>
  ({ contractAddress: "0xc1", tokenId: "1", standard, ...(service === undefined ? {} : { service }) }) as unknown as ApiToken;

test("tokens from POP and certificate collections are soulbound", () => {
  expect(isSoulbound(token("pop-protocol"))).toBe(true);
  expect(isSoulbound(token("certificate-emission"))).toBe(true);
});

test("other services, a null service and a missing service are not soulbound", () => {
  expect(isSoulbound(token("ip-erc721"))).toBe(false);
  expect(isSoulbound(token(null))).toBe(false);
  expect(isSoulbound(token())).toBe(false);
});

test("without a service the kind falls back to the token standard", () => {
  expect(tokenKind(token())).toBe("standard");
  expect(tokenKind(token(undefined, "ERC1155"))).toBe("edition");
  expect(tokenKind(token("pop-protocol"))).toBe("pop");
});

test("only works can be remixed: not editions, tickets, memberships, credentials or licenses", async () => {
  const { isRemixable } = await import("./token-kind.js");
  expect(isRemixable("standard")).toBe(true);
  expect(isRemixable("standard", "ip-nft")).toBe(true);
  expect(isRemixable("standard", "drop")).toBe(true);
  expect(isRemixable("standard", "external")).toBe(true);
  expect(isRemixable("standard", "license")).toBe(false);
  expect(isRemixable("standard", "pop")).toBe(false);
  for (const kind of ["edition", "ticket", "membership", "pop"] as const) expect(isRemixable(kind)).toBe(false);
});

test("a certificate is labelled Certificate by its service, otherwise by its own type, never by the default NFT", () => {
  expect(certificateLabel("certificate-emission", "NFT")).toBe("Certificate");
  expect(certificateLabel("pop-protocol", "Art")).toBe("Art");
  expect(certificateLabel("pop-protocol", "NFT")).toBeNull();
  expect(certificateLabel("pop-protocol", null)).toBeNull();
});
