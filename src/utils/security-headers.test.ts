import { expect, test } from "bun:test";
import { securityHeaders } from "./security-headers.js";

const BACKEND = "https://api.medialane.io";

const directives = (csp: string) => new Set(csp.split(";").map((d) => d.trim()).filter(Boolean));
const asMap = (headers: { key: string; value: string }[]) => Object.fromEntries(headers.map(({ key, value }) => [key, key.startsWith("Content-Security-Policy") ? directives(value) : value]));

test("medialane-io's options reproduce its current headers", () => {
  const ioToday = [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "SAMEORIGIN" },
    { key: "Content-Security-Policy", value: "base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'" },
    {
      key: "Content-Security-Policy-Report-Only",
      value: [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob: https:",
        "media-src 'self' data: blob: https:",
        "font-src 'self' data:",
        `connect-src 'self' ${BACKEND} https://uploads.pinata.cloud https://www.google-analytics.com https://region1.google-analytics.com`,
        "worker-src 'self' blob:",
        "frame-src 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        "frame-ancestors 'self'",
        "form-action 'self'",
      ].join("; "),
    },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  ];
  const shared = securityHeaders({
    frameAncestors: "'self'",
    permissions: ["camera", "microphone", "geolocation"],
    reportOnly: { connectSrc: [BACKEND, "https://uploads.pinata.cloud", "https://www.google-analytics.com", "https://region1.google-analytics.com"] },
  });
  expect(asMap(shared)).toEqual(asMap(ioToday));
});

test("medialane-starknet's options reproduce its current headers, plus the matching legacy frame header", () => {
  const starknetToday = [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Content-Security-Policy", value: "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
    { key: "X-Frame-Options", value: "DENY" },
  ];
  const shared = securityHeaders({ frameAncestors: "'none'", permissions: ["camera", "microphone", "geolocation", "payment"] });
  expect(asMap(shared)).toEqual(asMap(starknetToday));
});
