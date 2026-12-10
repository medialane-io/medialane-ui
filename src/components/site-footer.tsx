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
  SITE_FOOTER_SOCIAL_LINKS,
  SITE_FOOTER_TAGLINE,
} from "../data/site-footer.js";

export interface SiteFooterProps {
  /** The address of the site showing the footer, such as https://portal.medialane.io. Its links open inside the site. */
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

  return (
    <footer className="mt-auto">
      <div className="mx-auto w-full max-w-screen-xl px-4 pb-8 pt-10 sm:px-6 lg:pb-10 lg:pt-12">
        <section
          aria-label={t("Features")}
          className="scrollbar-none -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-9 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-y-12 sm:overflow-visible sm:px-0 lg:grid-cols-4 lg:grid-rows-[repeat(5,auto)] lg:gap-x-12 lg:gap-y-6"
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

        <div className="mt-16 flex flex-col gap-12 lg:mt-24 xl:flex-row xl:justify-between xl:gap-20">
          <section className="max-w-sm space-y-5">
            <h2>
              {/* Both logos are in the page and the theme class picks one, so the logo needs no script to appear. */}
              <Link href="/" className="inline-block transition-opacity hover:opacity-80">
                <NextImage src="/medialane-dark-logo.png" alt="Medialane" width={196} height={34} className="dark:hidden" />
                <NextImage src="/medialane-light-logo.png" alt="Medialane" width={196} height={34} className="hidden dark:block" />
              </Link>
            </h2>
            <p className={`text-pretty leading-relaxed ${SOFT}`}>{t(SITE_FOOTER_TAGLINE)}</p>
          </section>

          <nav
            aria-label={t("Footer")}
            className="scrollbar-none -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-6 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-x-12 sm:overflow-visible sm:px-0 xl:grid-cols-[repeat(3,auto)] xl:gap-x-20"
          >
            {SITE_FOOTER_LINK_GROUPS.map(({ title, links }) => (
              <div key={title} className="w-[42%] shrink-0 snap-start space-y-3 sm:w-auto">
                <h3 className="font-display font-semibold">{t(title)}</h3>
                <ul className={`text-[0.9375rem] ${SOFT}`}>
                  {links.map(({ label, href }) => (
                    <li key={label}>
                      <FooterLink href={siteFooterHref(href, siteUrl)} label={t(label)} className={`inline-block py-1.5 ${LINK_CLASS}`} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className={`mt-16 flex flex-col-reverse gap-6 text-sm sm:flex-row sm:items-center sm:justify-between lg:mt-20 ${SOFT}`}>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <p>© {new Date().getFullYear()} Medialane DAO</p>
            <FooterLink href={MEDIALANE_TERMS_URL} label={t("Terms")} />
            <FooterLink href={MEDIALANE_PRIVACY_URL} label={t("Privacy")} />
          </div>
          <ul aria-label={t("Follow Medialane")} className="flex gap-2">
            {SITE_FOOTER_SOCIAL_LINKS.map(({ label, href, icon: Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="grid h-10 w-10 place-items-center rounded-full border border-border transition-colors hover:border-foreground/25 hover:text-foreground"
                >
                  <Icon className="h-4 w-4" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
