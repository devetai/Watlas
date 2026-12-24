import { createHash } from "node:crypto";

// Hash the inline boot scripts in trusted, already-validated Astro HTML.
// A production host must use the same immutable artifact and tested policy,
// never hash arbitrary user-provided HTML. React diagram positioning needs inline styles.
export function staticHeaders(html) {
  const hashes = new Set();
  if (html !== undefined) {
    for (const match of html.matchAll(/<script\b([^>]*?)>([\s\S]*?)<\/script\s*>/gi)) {
      if (/\bsrc\s*=/i.test(match[1]) || !match[2]) continue;
      // HTML parsing normalizes CRLF and CR in script text.
      const normalized = match[2].replace(/\r\n?/g, "\n");
      hashes.add(`'sha256-${createHash("sha256").update(normalized).digest("base64")}'`);
    }
  }
  return {
    "Content-Security-Policy": [
      "default-src 'none'",
      ["script-src 'self'", ...hashes].join(" "),
      "script-src-attr 'none'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "font-src 'self'",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'none'",
      "frame-ancestors 'none'",
      "form-action 'self'"
    ].join("; "),
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
    "X-Frame-Options": "DENY"
  };
}
