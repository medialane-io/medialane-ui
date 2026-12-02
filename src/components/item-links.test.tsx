import { expect, test, mock, afterEach } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import type { ReactNode } from "react";
import type { ApiCollection, ApiOrder } from "@medialane/sdk";
import { I18nProvider } from "../i18n/provider.js";

mock.module("next/image", () => ({ default: ({ alt }: { alt?: string }) => <span data-alt={alt} /> }));

const { CollectionCard } = await import("./collection-card.js");
const { CollectionShowcase } = await import("./collection-showcase.js");
const { ActivityTicker } = await import("./activity-ticker.js");
const { ParentAttributionBanner } = await import("./parent-attribution-banner.js");

afterEach(() => cleanup());

const inPortuguese = (node: ReactNode) => render(<I18nProvider locale="pt" messages={{}}>{node}</I18nProvider>);
const hrefs = (container: HTMLElement) => Array.from(container.querySelectorAll("a"), (a) => a.getAttribute("href"));

const collection = { chain: "STARKNET", contractAddress: "0x1", name: "TAO", image: null, totalSupply: 2 } as unknown as ApiCollection;

const order = {
  orderHash: "0xh",
  chain: "STARKNET",
  nftContract: "0xc",
  nftTokenId: "7",
  price: { formatted: "1", currency: "STRK" },
  token: { name: "Loop", image: null },
} as unknown as ApiOrder;

test("a collection card links to the collection on its chain", () => {
  const { container } = inPortuguese(<CollectionCard collection={collection} />);
  expect(hrefs(container)).toContain("/pt/collections/starknet/0x1");
});

test("the collection showcase links each collection on its chain", () => {
  const { container } = inPortuguese(<CollectionShowcase collections={[collection]} isLoading={false} />);
  expect(hrefs(container)).toContain("/pt/collections/starknet/0x1");
});

test("the activity ticker links each listing to its asset on its chain", () => {
  const { container } = inPortuguese(<ActivityTicker orders={[order, order, order]} />);
  expect(hrefs(container)).toContain("/pt/asset/starknet/0xc/7");
});

test("the remix banner links the parent asset on its chain", () => {
  const { container } = inPortuguese(<ParentAttributionBanner chain="STARKNET" parentContract="0xp" parentTokenId="3" />);
  expect(hrefs(container)).toEqual(["/pt/asset/starknet/0xp/3"]);
});
