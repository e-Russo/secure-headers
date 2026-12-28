import assert from "node:assert/strict";
import { test } from "node:test";
import { analyze, parseCsp } from "../src/checks.ts";
import { fixes } from "../src/fixes.ts";
import { normalizeTarget } from "../src/scan.ts";

const STRONG = {
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "content-security-policy": "default-src 'self'; script-src 'self' 'nonce-abc'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "permissions-policy": "camera=()",
  "cross-origin-opener-policy": "same-origin",
};
const run = (headers: Record<string, string>, extra: Partial<Parameters<typeof analyze>[0]> = {}) =>
  analyze({ finalUrl: "https://example.com/", headers, cookies: [], httpRedirectsToHttps: true, ...extra });
const status = (r: ReturnType<typeof run>, id: string) => r.checks.find((c) => c.id === id)?.status;

test("a hardened site gets A+ and no fixes", () => {
  const r = run(STRONG);
  assert.equal(r.grade, "A+");
  assert.equal(r.score, 100);
  assert.ok(fixes(r.checks).empty);
});

test("a bare site fails the key checks and gets F", () => {
  const r = run({});
  assert.equal(r.grade, "F");
  for (const id of ["hsts", "csp", "xcto", "framing"]) assert.equal(status(r, id), "fail", id);
});

test("plain HTTP is always F", () => {
  assert.equal(run(STRONG, { finalUrl: "http://example.com/" }).grade, "F");
});

test("weak CSP is flagged with the reasons", () => {
  const r = run({ ...STRONG, "content-security-policy": "default-src * 'unsafe-inline' 'unsafe-eval'" });
  const csp = r.checks.find((c) => c.id === "csp")!;
  assert.equal(csp.status, "warn");
  assert.match(csp.message, /unsafe-inline/);
  assert.match(csp.message, /unsafe-eval/);
  assert.ok(csp.penalty <= 20);
});

test("nonce makes unsafe-inline acceptable, report-only is a warning", () => {
  assert.equal(status(run({ ...STRONG, "content-security-policy": "script-src 'nonce-x' 'unsafe-inline'; object-src 'none'; base-uri 'none'" }), "csp"), "pass");
  const ro = { ...STRONG } as Record<string, string>;
  ro["content-security-policy-report-only"] = ro["content-security-policy"]!;
  delete ro["content-security-policy"];
  assert.equal(status(run(ro), "csp"), "warn");
});

test("cookies, disclosure and short HSTS are caught", () => {
  const r = run({ ...STRONG, server: "nginx/1.18.0", "x-powered-by": "PHP/8.1", "strict-transport-security": "max-age=300" }, { cookies: ["sid=1; Path=/", "ok=1; Secure; HttpOnly; SameSite=Lax"] });
  assert.equal(status(r, "cookies"), "warn");
  assert.match(r.checks.find((c) => c.id === "cookies")!.value!, /^sid/);
  assert.equal(status(r, "disclosure"), "warn");
  assert.equal(status(r, "hsts"), "warn");
});

test("fixes cover every stack and only missing headers", () => {
  const f = fixes(run({ ...STRONG, "x-content-type-options": "" }).checks);
  assert.equal(f.fixes.length, 4);
  for (const fix of f.fixes) {
    assert.match(fix.code, /X-Content-Type-Options/);
    assert.doesNotMatch(fix.code, /Strict-Transport-Security/);
  }
});

test("parseCsp keeps the first directive", () => {
  assert.deepEqual(parseCsp("script-src 'self'; script-src *").get("script-src"), ["'self'"]);
});

test("rejects local, private and odd targets", () => {
  for (const bad of ["localhost", "http://127.0.0.1", "10.0.0.1", "192.168.1.1", "printer.local", "ftp://example.com", "https://a:b@example.com", "example.com:22", "[::1]", "intranet"]) {
    assert.throws(() => normalizeTarget(bad), bad);
  }
  assert.equal(normalizeTarget("example.com").toString(), "https://example.com/");
  assert.equal(normalizeTarget("http://example.com/a#b").toString(), "http://example.com/a");
});
