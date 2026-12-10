import { expect, mock, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nProvider } from "../i18n/provider.js";
import { loadCatalog } from "../i18n/catalogs.js";

mock.module("next/image", () => ({
  default: ({ src, alt, className }: { src: string; alt: string; className?: string }) => <img src={src} alt={alt} className={className} />,
}));

const { SiteFooter } = await import("./site-footer.js");

const PORTAL = "https://portal.medialane.io";
const APP = "https://medialane.io";

const footer = (siteUrl: string) => renderToStaticMarkup(<SiteFooter siteUrl={siteUrl} />);
const anchor = (html: string, label: string) => html.match(new RegExp(`<a [^>]*>${label}</a>`))?.[0] ?? "";

test("the footer shows the Medialane logo in the server-rendered page, for both themes", () => {
  const heading = footer(PORTAL).match(/<h2[^>]*>.*?<\/h2>/s)?.[0] ?? "";
  expect(heading).toContain("medialane-dark-logo.png");
  expect(heading).toContain("medialane-light-logo.png");
  expect(heading.match(/alt="Medialane"/g)).toHaveLength(2);
});

test("on the portal, portal pages open as paths inside the site", () => {
  expect(anchor(footer(PORTAL), "Pricing")).toContain('href="/pricing"');
});

test("on another Medialane site, portal pages keep their full address and open in the same tab", () => {
  const link = anchor(footer(APP), "Pricing");
  expect(link).toContain(`href="${PORTAL}/pricing"`);
  expect(link).not.toContain("target=");
});

test("the footer leaves out the link to the home page of the site showing it", () => {
  expect(anchor(footer(APP), "medialane.io")).toBe("");
  expect(anchor(footer(PORTAL), "medialane.io")).toContain(`href="${APP}"`);
});

test("links to sites outside Medialane open in a new tab", () => {
  const link = anchor(footer(APP), "GitHub");
  expect(link).toContain('target="_blank"');
  expect(link).toContain('rel="noopener noreferrer"');
});

test("the footer is shown in the reader's language", async () => {
  const html = renderToStaticMarkup(
    <I18nProvider locale="pt" messages={await loadCatalog("pt")}>
      <SiteFooter siteUrl={APP} />
    </I18nProvider>,
  );
  expect(html).toContain("Privacidade e segurança");
  expect(anchor(html, "Preços")).toContain(`href="${PORTAL}/pricing"`);
});
