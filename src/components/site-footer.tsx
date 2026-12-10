"use client";

import type { CSSProperties } from "react";
import NextImage from "next/image";
import Link from "./link.js";
import { useT } from "../i18n/provider.js";
import {
  MEDIALANE_PRIVACY_URL,
  MEDIALANE_TERMS_URL,
  SITE_FOOTER_FEATURE_GROUPS,
  SITE_FOOTER_LINK_GROUPS,
  SITE_FOOTER_TAGLINE,
} from "../data/site-footer.js";

export interface SiteFooterProps {
  /** The address of the site showing the footer, such as https://portal.medialane.io. Its links open inside the site, and the link to its own home page is left out. */
  siteUrl: string;
}

const SOFT = "text-muted-foreground";
const LINK_CLASS = "transition-colors hover:text-foreground";

/** A link on this site becomes a path, so it opens inside the site. Any other link keeps its full address. */
function siteFooterHref(href: string, siteUrl: string): string {
  const url = new URL(href);
  return url.origin === new URL(siteUrl).origin ? `${url.pathname}${url.search}${url.hash}` : href;
}

function isMedialaneSite(href: string): boolean {
  const { hostname } = new URL(href);
  return hostname === "medialane.io" || hostname.endsWith(".medialane.io");
}

function FooterLink({ href, label, className = LINK_CLASS }: { href: string; label: string; className?: string }) {
  if (href.startsWith("/")) {
    return (
      <Link href={href} className={className}>
        {label}
      </Link>
    );
  }
  return isMedialaneSite(href) ? (
    <a href={href} className={className}>
      {label}
    </a>
  ) : (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {label}
    </a>
  );
}

export function SiteFooter({ siteUrl }: SiteFooterProps) {
  const t = useT();
  const linkGroups = SITE_FOOTER_LINK_GROUPS.map(({ title, links }) => ({
    title,
    links: links.map((link) => ({ ...link, href: siteFooterHref(link.href, siteUrl) })).filter((link) => link.href !== "/"),
  }));

  return (
    <footer className="mt-auto border-t border-border">
      <div className="mx-auto w-full max-w-screen-xl px-4 pb-8 pt-16 sm:px-6 lg:pb-10 lg:pt-24">
        <section className="grid gap-5 lg:grid-cols-[1.25fr_1fr] lg:gap-20">
          <h2>
            {/* Both logos are in the page and the theme class picks one, so the logo needs no script to appear. */}
            <Link href="/" className="inline-block transition-opacity hover:opacity-80">
              <NextImage src="/medialane-dark-logo.png" alt="Medialane" width={231} height={40} className="dark:hidden" />
              <NextImage src="/medialane-light-logo.png" alt="Medialane" width={231} height={40} className="hidden dark:block" />
            </Link>
          </h2>
          <p className={`text-pretty text-[1.0625rem] leading-relaxed lg:pt-1 ${SOFT}`}>{t(SITE_FOOTER_TAGLINE)}</p>
        </section>

        <section
          aria-label={t("Features")}
          className="scrollbar-none -mx-4 mt-14 flex snap-x snap-mandatory scroll-px-4 gap-9 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-y-12 sm:overflow-visible sm:px-0 lg:mt-20 lg:grid-cols-4 lg:grid-rows-[repeat(5,auto)] lg:gap-x-12 lg:gap-y-6"
        >
          {SITE_FOOTER_FEATURE_GROUPS.map(({ title, hue, features }) => (
            <div
              key={title}
              style={{ "--hue": hue } as CSSProperties}
              className="flex w-[78%] shrink-0 snap-start flex-col gap-6 sm:w-auto lg:row-span-5 lg:grid lg:grid-rows-subgrid"
            >
              <h3 className="font-display text-lg font-semibold">{t(title)}</h3>
              <ul className="space-y-6 lg:row-span-4 lg:grid lg:grid-rows-subgrid lg:space-y-0">
                {features.map(({ icon: Icon, title: name, description }) => (
                  <li key={name} className="flex gap-3.5">
                    <Icon aria-hidden strokeWidth={1.6} className="mt-0.5 h-5 w-5 shrink-0 text-[hsl(var(--hue))]" />
                    <div className="space-y-0.5">
                      <h4 className="text-[0.9375rem] font-medium">{t(name)}</h4>
                      <p className={`text-pretty text-sm ${SOFT}`}>{t(description)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <div className="mt-14 border-t border-border pt-12 lg:mt-20 lg:pt-14">
          <nav
            aria-label={t("Footer")}
            className="scrollbar-none -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-6 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-y-10 sm:overflow-visible sm:px-0 lg:grid-cols-[repeat(5,auto)] lg:justify-between"
          >
            {linkGroups.map(({ title, links }) => (
              <div key={title} className="w-[42%] shrink-0 snap-start space-y-3 sm:w-auto">
                <h3 className="font-display font-semibold">{t(title)}</h3>
                <ul className={`text-[0.9375rem] ${SOFT}`}>
                  {links.map((link) => (
                    <li key={link.label}>
                      <FooterLink href={link.href} label={t(link.label)} className={`inline-block py-1.5 ${LINK_CLASS}`} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className={`mt-14 flex flex-wrap gap-x-5 gap-y-2 text-sm lg:mt-16 ${SOFT}`}>
          <p>© {new Date().getFullYear()} Medialane DAO</p>
          <FooterLink href={MEDIALANE_TERMS_URL} label={t("Terms")} />
          <FooterLink href={MEDIALANE_PRIVACY_URL} label={t("Privacy")} />
        </div>
      </div>
    </footer>
  );
}
