export interface SecurityHeaderOptions {
  /** Who may frame the app: "'self'" or "'none'". Also sets the matching X-Frame-Options. */
  frameAncestors: "'self'" | "'none'";
  /** Browser features the app turns off, e.g. ["camera", "microphone", "geolocation"]. */
  permissions: string[];
  /** When set, also sends the full policy as Content-Security-Policy-Report-Only with these extra connect-src origins. */
  reportOnly?: { connectSrc: string[] };
}

const BASE_DIRECTIVES = ["base-uri 'self'", "object-src 'none'", "form-action 'self'"];

export function securityHeaders({ frameAncestors, permissions, reportOnly }: SecurityHeaderOptions): { key: string; value: string }[] {
  const enforced = [...BASE_DIRECTIVES, `frame-ancestors ${frameAncestors}`];
  const headers = [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: frameAncestors === "'self'" ? "SAMEORIGIN" : "DENY" },
    { key: "Content-Security-Policy", value: enforced.join("; ") },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: permissions.map((feature) => `${feature}=()`).join(", ") },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  ];
  if (reportOnly) {
    headers.push({
      key: "Content-Security-Policy-Report-Only",
      value: [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob: https:",
        "media-src 'self' data: blob: https:",
        "font-src 'self' data:",
        ["connect-src 'self'", ...reportOnly.connectSrc].join(" "),
        "worker-src 'self' blob:",
        "frame-src 'self'",
        ...enforced,
      ].join("; "),
    });
  }
  return headers;
}
