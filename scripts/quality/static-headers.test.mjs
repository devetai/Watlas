// The security policy, directive by directive. A change here is a decision of the owner.
import assert from "node:assert/strict";
import { test } from "node:test";
import { staticHeaders } from "./static-headers.mjs";

const directives = html => new Map(staticHeaders(html)["Content-Security-Policy"].split("; ").map(directive => {
  const [name, ...values] = directive.split(" ");
  return [name, values];
}));

test("the policy has exactly these directives", () => {
  assert.deepEqual(Object.fromEntries(directives("<p>x</p>")), {
    "default-src": ["'none'"], "script-src": ["'self'"], "script-src-attr": ["'none'"], "style-src": ["'self'"],
    "font-src": ["'self'"], // fonts of the site itself, 30 December 2026
    "img-src": ["'self'"], // pointers drawn by us, 31 December 2026
    "connect-src": ["'self'"], "object-src": ["'none'"], "base-uri": ["'none'"], "frame-ancestors": ["'none'"], "form-action": ["'self'"],
  });
});

test("nothing opens it: no wildcard, no other origin, no unsafe word, whatever the page holds", () => {
  const values = [...directives('<script>a()</script><style>b{}</style><link href="https://fonts.example/x.woff2">').values()].flat();
  for (const value of values) assert.match(value, /^'(?:self|none|sha256-[A-Za-z0-9+/]{43}=)'$/);
});
