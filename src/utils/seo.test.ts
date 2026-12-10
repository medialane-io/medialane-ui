import { expect, test } from "bun:test";
import { createSeo } from "./seo.js";

const seo = createSeo({ appUrl: "https://example.test/" });

test("absolute URLs join the app URL and keep full URLs as they are", () => {
  expect(seo.APP_URL).toBe("https://example.test");
  expect(seo.absoluteUrl("/marketplace")).toBe("https://example.test/marketplace");
  expect(seo.absoluteUrl("marketplace")).toBe("https://example.test/marketplace");
  expect(seo.absoluteUrl("https://other.test/x")).toBe("https://other.test/x");
});

test("social metadata titles with the brand and falls back to the default image", () => {
  const social = seo.buildSocialMetadata({ title: "Drum Loops", description: "Beats." });
  expect(social.openGraph?.title).toBe("Drum Loops | Medialane");
  expect((social.twitter as { images: string[] }).images).toEqual(["https://example.test/og-image.jpg"]);
});

test("social metadata names the site and keeps a title that already starts with the brand", () => {
  const social = seo.buildSocialMetadata({ title: "Medialane Creator Launchpad & NFT Marketplace", description: "Home." });
  expect(social.openGraph?.title).toBe("Medialane Creator Launchpad & NFT Marketplace");
  expect(social.openGraph?.siteName).toBe("Medialane");
});

test("social metadata gives the page URL and language when the page passes them", () => {
  const social = seo.buildSocialMetadata({ title: "Marketplace", description: "Buy.", path: "/pt/marketplace", locale: "pt_BR" });
  expect((social.openGraph as { url: string }).url).toBe("https://example.test/pt/marketplace");
  expect(social.openGraph?.locale).toBe("pt_BR");
});

test("breadcrumbs number their items and link absolutely", () => {
  const crumbs = seo.buildBreadcrumbJsonLd([{ name: "Marketplace", path: "/marketplace" }, { name: "Asset", path: "/asset/1" }]);
  expect(crumbs.itemListElement[1]).toEqual({ "@type": "ListItem", position: 2, name: "Asset", item: "https://example.test/asset/1" });
});

test("long descriptions are cut at 160 characters with an ellipsis", () => {
  expect(seo.truncateDescription("a".repeat(200))).toHaveLength(160);
  expect(seo.truncateDescription("a".repeat(200)).endsWith("…")).toBe(true);
  expect(seo.truncateDescription("short")).toBe("short");
});
