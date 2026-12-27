import assert from "node:assert/strict";
import { test } from "node:test";
import { checkTls, checkTransport, waitFor } from "./production-check.mjs";

const now = Date.parse("2027-01-01T00:00:00Z");
const refused = Object.assign(new Error("refused"), { code: "ERR_SSL_TLSV1_ALERT_PROTOCOL_VERSION" });
const good = { protocol: "TLSv1.3", authorized: true, validTo: "Mar  1 00:00:00 2027 GMT" };
const server = (current, old = refused) => async (_host, options) => {
  const answer = options?.maxVersion ? old : current;
  if (answer instanceof Error) throw answer;
  return answer;
};

test("TLS: a trusted certificate that lasts and a modern protocol are required", async () => {
  assert.deepEqual(await checkTls("example.com", { shake: server(good), now }), { protocol: "TLSv1.3", daysLeft: 59 });
  for (const [current, old, message] of [
    [{ ...good, authorized: false }, refused, /not trusted/],
    [{ ...good, protocol: "TLSv1.1" }, refused, /TLS 1\.2/],
    [{ ...good, validTo: "Jan 5 00:00:00 2027 GMT" }, refused, /expires in 4 days/],
    [good, good, /accepts TLS 1\.1/],
    // The client itself could not offer the old version: not evidence.
    [good, Object.assign(new Error("local"), { code: "ERR_SSL_NO_PROTOCOLS_AVAILABLE" }), /Could not tell/],
    [Object.assign(new Error("expired"), { code: "CERT_HAS_EXPIRED" }), refused, /expired/]
  ]) await assert.rejects(checkTls("example.com", { shake: server(current, old), now }), message);
});

test("transport: HTTP goes to the same HTTPS page and HSTS lasts a year", async () => {
  const site = (location, status, hsts) => async url => url.protocol === "http:"
    ? new Response(null, { status, headers: { location } })
    : new Response("ok", { headers: hsts ? { "strict-transport-security": hsts } : {} });
  const page = "https://example.com/vi/explore/";
  await checkTransport("https://example.com", site(page, 308, "max-age=63072000"));
  await assert.rejects(checkTransport("https://example.com", site(page, 302, "max-age=63072000")), /permanently/);
  await assert.rejects(checkTransport("https://example.com", site("https://other.example/vi/explore/", 308, "max-age=63072000")), /same page/);
  await assert.rejects(checkTransport("https://example.com", site(page, 308, "max-age=60")), /one year/);
  await assert.rejects(checkTransport("https://example.com", site(page, 308)), /one year/);
});

test("waiting stops at the first success, and at the deadline with the last failure", async () => {
  let time = 0;
  const timing = { clock: () => time, pause: async ms => { time += ms; }, report: () => {} };
  let calls = 0;
  const eventually = async () => { if (++calls < 3) throw new Error("still the old release"); return "live"; };
  assert.deepEqual(await waitFor(eventually, 120, timing), { result: "live", attempts: 3 });
  calls = -10; time = 0;
  await assert.rejects(waitFor(eventually, 60, timing), /still the old release/);
  assert.equal(calls, -6);
  calls = 0;
  await assert.rejects(waitFor(eventually, 0, timing), /still the old release/);
  assert.equal(calls, 1);
});
