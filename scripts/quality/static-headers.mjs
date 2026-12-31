import { createHash } from "node:crypto";

/** Exactly this tag marks data for search engines. Browsers never run it, so the CSP needs no hash. */
export const structuredDataTag = '<script type="application/ld+json">';

/** CSP hashes of the inline scripts or styles in trusted, already-validated Astro HTML. */
export function inlineHashes(html, tag) {
  const hashes = new Set();
  for (const match of html.matchAll(new RegExp(`<${tag}\\b([^>]*?)>([\\s\\S]*?)</${tag}\\s*>`, "gi"))) {
    if (/\bsrc\s*=/i.test(match[1]) || !match[2] || match[0].startsWith(structuredDataTag)) continue;
    // HTML parsing normalizes CRLF and CR in the text.
    const normalized = match[2].replace(/\r\n?/g, "\n");
    hashes.add(`'sha256-${createHash("sha256").update(normalized).digest("base64")}'`);
  }
  return [...hashes];
}

/** Browsers may keep a script, style or font whose name holds a hash of its content: changed
 * content gets another name. Everything else, 404 answers included, is fetched each time. */
export const publicCacheControl = path =>
  /^_astro\/[\w.-]+\.[\w-]{8}\.(?:js|css|woff2|svg)$/.test(path ?? "") ? "public, max-age=31536000, immutable" : "no-store";

// A production host must use the same immutable artifact and tested policy,
// never hash arbitrary user-provided HTML. Fonts come from the site itself. So do pictures: the pointers
// (ADR-027). It has no style attributes: React sets styles through the DOM, which this policy does not limit.
// Whoever adds one of them must extend the policy on purpose. Trusted Types cannot
// be required: Astro's React adapter restores static page content through innerHTML.
export function staticHeaders(html = "") {
  return {
    "Content-Security-Policy": [
      "default-src 'none'",
      ["script-src 'self'", ...inlineHashes(html, "script")].join(" "),
      "script-src-attr 'none'",
      ["style-src 'self'", ...inlineHashes(html, "style")].join(" "),
      "font-src 'self'",
      "img-src 'self'",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'none'",
      "frame-ancestors 'none'",
      "form-action 'self'"
    ].join("; "),
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
    "X-Frame-Options": "DENY"
  };
}
