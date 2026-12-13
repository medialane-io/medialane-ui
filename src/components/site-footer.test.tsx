import { expect, mock, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nProvider } from "../i18n/provider.js";
import { loadCatalog } from "../i18n/catalogs.js";

mock.module("next/image", () => ({
  default: ({ src, alt, className }: { src: string; alt: string; className?: string }) => <img src={src} alt={alt} className={className} />,
}));

const { SiteFooter } = await import("./site-footer.js");
const { LAUNCHPAD_MARKETPLACE_FOOTER_BOTTOM_LINKS, LAUNCHPAD_MARKETPLACE_FOOTER_LINK_GROUPS, PORTAL_FOOTER_LINK_GROUPS } = await import(
  "../data/site-footer.js"
);

const portalFooter = () => renderToStaticMarkup(<SiteFooter linkGroups={PORTAL_FOOTER_LINK_GROUPS} />);
const launchpadFooter = () =>
  renderToStaticMarkup(
    <SiteFooter linkGroups={LAUNCHPAD_MARKETPLACE_FOOTER_LINK_GROUPS} bottomLinks={LAUNCHPAD_MARKETPLACE_FOOTER_BOTTOM_LINKS} />,
  );
const anchor = (html: string, label: string) => html.match(new RegExp(`<a [^>]*>${label}</a>`))?.[0] ?? "";

test("the footer shows the Medialane logo in the server-rendered page, for both themes", () => {
  const heading = portalFooter().match(/<h2[^>]*>.*?<\/h2>/s)?.[0] ?? "";
  expect(heading).toContain("medialane-dark-logo.png");
  expect(heading).toContain("medialane-light-logo.png");
  expect(heading.match(/alt="Medialane"/g)).toHaveLength(2);
});

test("the portal footer shows the portal's menus, with its pages as paths", () => {
  const html = portalFooter();
  expect(anchor(html, "Pricing")).toContain('href="/pricing"');
  expect(html).not.toContain(">Single NFT<");
});

test("the launchpad and marketplace footer shows its own menus and the documentation beside the legal links", () => {
  const html = launchpadFooter();
  expect(anchor(html, "Single NFT")).toContain('href="/launchpad/single-editions"');
  expect(html).not.toContain(">Pricing<");
  const docs = anchor(html, "Documentation");
  expect(docs).toContain('href="https://docs.medialane.io"');
  expect(docs).not.toContain("target=");
});

test("the networks show as named icon links that open in a new tab", () => {
  const link = portalFooter().match(/<a [^>]*aria-label="GitHub"[^>]*>/)?.[0] ?? "";
  expect(link).toContain('href="https://github.com/medialane-io"');
  expect(link).toContain('target="_blank"');
  expect(link).toContain('rel="noopener noreferrer"');
});

test("the footer is shown in the reader's language", async () => {
  const html = renderToStaticMarkup(
    <I18nProvider locale="pt" messages={await loadCatalog("pt")}>
      <SiteFooter linkGroups={LAUNCHPAD_MARKETPLACE_FOOTER_LINK_GROUPS} />
    </I18nProvider>,
  );
  expect(html).toContain("Privacidade e segurança");
  expect(html).toContain(">Explorar<");
});

test("the app width spans the window with the page padding", () => {
  const app = renderToStaticMarkup(<SiteFooter linkGroups={LAUNCHPAD_MARKETPLACE_FOOTER_LINK_GROUPS} width="app" />);
  expect(app).toContain("lg:px-8");
  expect(app).not.toContain("max-w-screen-xl");
  expect(portalFooter()).toContain("max-w-screen-xl");
});

test("the footer has no hover effects or transparency", () => {
  const html = renderToStaticMarkup(<SiteFooter linkGroups={LAUNCHPAD_MARKETPLACE_FOOTER_LINK_GROUPS} width="app" />);
  expect(html).not.toMatch(/hover:|opacity|transition/);
  expect(html).not.toMatch(/(foreground|border|background)\/\d/);
  expect(html).toContain('<footer class="relative');
});

test("the logo, tagline and network icons close the menu row, after the features", () => {
  const html = launchpadFooter();
  const features = html.indexOf('aria-label="Features"');
  const menus = html.indexOf('aria-label="Footer"');
  const logo = html.indexOf("<h2");
  const tagline = html.indexOf("Tokenization, IP protection, content licensing and monetization.");
  const github = html.indexOf('aria-label="GitHub"');
  expect(features).toBeGreaterThan(-1);
  expect(features).toBeLessThan(menus);
  expect(menus).toBeLessThan(logo);
  expect(logo).toBeLessThan(tagline);
  expect(tagline).toBeLessThan(github);
});

test("the network icons have no ring and no Follow heading", () => {
  const html = portalFooter();
  const link = html.match(/<a [^>]*aria-label="GitHub"[^>]*>/)?.[0] ?? "";
  expect(link).not.toContain("border");
  expect(link).not.toContain("rounded-full");
  expect(html).not.toMatch(/<h3[^>]*>Follow<\/h3>/);
  expect(html).toContain('aria-label="Follow"');
});
