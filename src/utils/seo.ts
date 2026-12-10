import type { Metadata } from "next";

export interface BreadcrumbItem {
  name: string;
  path: string;
}

const defaultRobots: Metadata["robots"] = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
    "max-video-preview": -1,
  },
};

export function truncateDescription(value: string, max = 160): string {
  if (value.length <= max) return value;
  return `${value.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

/** SEO helpers bound to one app's public URL. */
export function createSeo({ appUrl }: { appUrl: string }) {
  const APP_URL = appUrl.replace(/\/$/, "");

  function absoluteUrl(path = "/"): string {
    if (/^https?:\/\//i.test(path)) return path;
    const normalized = path.startsWith("/") ? path : `/${path}`;
    return `${APP_URL}${normalized}`;
  }

  function socialImage(imageUrl?: string | null, alt = "Medialane") {
    const url = imageUrl || absoluteUrl("/og-image.jpg");
    return { url, width: 1200, height: 630, alt };
  }

  function buildSocialMetadata(opts: {
    title: string;
    description: string;
    imageUrl?: string | null;
    imageAlt?: string;
    path?: string;
    locale?: string;
  }): Pick<Metadata, "openGraph" | "twitter"> {
    const ogTitle = opts.title.startsWith("Medialane") ? opts.title : `${opts.title} | Medialane`;
    const image = socialImage(opts.imageUrl, opts.imageAlt ?? opts.title);

    return {
      openGraph: {
        type: "website",
        siteName: "Medialane",
        title: ogTitle,
        description: opts.description,
        images: [image],
        ...(opts.path !== undefined && { url: absoluteUrl(opts.path) }),
        ...(opts.locale !== undefined && { locale: opts.locale }),
      },
      twitter: {
        card: "summary_large_image",
        title: ogTitle,
        description: opts.description,
        images: [image.url],
      },
    };
  }

  function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
    return {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: items.map((item, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: item.name,
        item: absoluteUrl(item.path),
      })),
    };
  }

  function buildProductJsonLd(opts: {
    name: string;
    path: string;
    description?: string;
    image?: string;
    sku?: string;
    brand?: string;
  }) {
    return {
      "@context": "https://schema.org",
      "@type": "Product",
      name: opts.name,
      url: absoluteUrl(opts.path),
      ...(opts.description && { description: opts.description }),
      ...(opts.image && { image: [opts.image] }),
      ...(opts.sku && { sku: opts.sku }),
      ...(opts.brand && { brand: { "@type": "Brand", name: opts.brand } }),
    };
  }

  return { APP_URL, absoluteUrl, defaultRobots, truncateDescription, buildSocialMetadata, buildBreadcrumbJsonLd, buildProductJsonLd };
}
