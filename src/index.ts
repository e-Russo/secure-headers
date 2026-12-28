// Worker entry: `/` playground, `/api/scan?url=` JSON report, `/badge.svg?url=` grade badge.
// Scans are cached per URL in the Workers cache and rate limited per client IP.

import { badge } from "./badge.ts";
import { fixes } from "./fixes.ts";
import { playground } from "./page.ts";
import { normalizeTarget, scan, ScanError, type Report } from "./scan.ts";
import { FAVICON, notFound } from "./theme.ts";

export interface Env {
  SCAN_LIMITER?: RateLimit;
}

type FullReport = Report & { fix: ReturnType<typeof fixes> };

const API_TTL = 600;
const BADGE_TTL = 3600;

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
};

const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...SECURITY_HEADERS, "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*", ...extra },
  });

async function cachedScan(target: URL, ctx: ExecutionContext): Promise<FullReport> {
  const cache = (caches as unknown as { default: Cache }).default;
  const key = new Request(`https://scan-cache.internal/v1/${encodeURIComponent(target.toString())}`);
  const hit = await cache.match(key);
  if (hit) return hit.json();
  const report = await scan(target);
  const full: FullReport = { ...report, fix: fixes(report.checks) };
  ctx.waitUntil(cache.put(key, new Response(JSON.stringify(full), { headers: { "Cache-Control": `public, max-age=${API_TTL}` } })));
  return full;
}

async function limited(request: Request, env: Env): Promise<boolean> {
  if (!env.SCAN_LIMITER) return false;
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  const { success } = await env.SCAN_LIMITER.limit({ key: ip });
  return !success;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const year = new Date().getUTCFullYear();

    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD", ...SECURITY_HEADERS } });
    }

    if (url.pathname === "/api/scan") {
      try {
        const target = normalizeTarget(url.searchParams.get("url") ?? "");
        if (await limited(request, env)) return json({ error: "Too many scans. Try again in a minute." }, 429, { "Retry-After": "60" });
        return json(await cachedScan(target, ctx), 200, { "Cache-Control": "no-store" });
      } catch (e) {
        if (e instanceof ScanError) return json({ error: e.message }, 400);
        return json({ error: "Scan failed." }, 500);
      }
    }

    if (url.pathname === "/badge.svg") {
      const theme = url.searchParams.get("theme") === "light" ? "light" : "dark";
      let grade = "?";
      try {
        const target = normalizeTarget(url.searchParams.get("url") ?? "");
        if (!(await limited(request, env))) grade = (await cachedScan(target, ctx)).grade;
      } catch {
        grade = "?";
      }
      return new Response(badge(grade, theme), {
        headers: {
          ...SECURITY_HEADERS,
          "Content-Type": "image/svg+xml; charset=utf-8",
          "Cache-Control": `public, max-age=${grade === "?" ? 300 : BADGE_TTL}`,
          "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
        },
      });
    }

    if (url.pathname === "/favicon.svg" || url.pathname === "/favicon.ico") {
      return new Response(FAVICON, { headers: { ...SECURITY_HEADERS, "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=604800" } });
    }

    const html = {
      ...SECURITY_HEADERS,
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "X-Frame-Options": "DENY",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=(), browsing-topics=()",
      "Cross-Origin-Opener-Policy": "same-origin",
    };

    if (url.pathname === "/") {
      const nonce = crypto.randomUUID().replaceAll("-", "");
      return new Response(playground(url.origin, nonce, year), {
        headers: {
          ...html,
          "Cache-Control": "no-store",
          "Content-Security-Policy": `default-src 'none'; connect-src 'self'; img-src 'self'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
        },
      });
    }

    return new Response(notFound(year), {
      status: 404,
      headers: { ...html, "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" },
    });
  },
};
