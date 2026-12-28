// Turns failed or weak checks into copy-paste config for each stack. Values are conservative baselines:
// the CSP in particular must be tuned per site, so it ships as Report-Only when none exists yet.

import type { Check } from "./checks.ts";

export interface Fix {
  stack: string;
  label: string;
  code: string;
}

interface Plan {
  set: [string, string][];
  hideVersions: boolean;
  notes: string[];
}

const BASELINE_CSP = "default-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";

export function plan(checks: Check[]): Plan {
  const bad = (id: string) => checks.some((c) => c.id === id && (c.status === "fail" || c.status === "warn"));
  const status = (id: string) => checks.find((c) => c.id === id)?.status;
  const set: [string, string][] = [];
  const notes: string[] = [];

  if (bad("hsts") && status("https") !== "fail") set.push(["Strict-Transport-Security", "max-age=31536000; includeSubDomains"]);
  if (bad("csp")) {
    const reportOnly = !checks.find((c) => c.id === "csp")?.value;
    set.push([reportOnly ? "Content-Security-Policy-Report-Only" : "Content-Security-Policy", BASELINE_CSP]);
    notes.push(
      reportOnly
        ? "The CSP starts as Report-Only: check the browser console for blocked resources, widen it, then rename the header to Content-Security-Policy."
        : "Your CSP is weak: replace 'unsafe-inline' with nonces or hashes, and tighten sources. The value above is a starting point, not a drop-in.",
    );
  }
  if (bad("xcto")) set.push(["X-Content-Type-Options", "nosniff"]);
  if (bad("framing")) set.push(["X-Frame-Options", "DENY"]);
  if (bad("referrer")) set.push(["Referrer-Policy", "strict-origin-when-cross-origin"]);
  if (bad("permissions")) set.push(["Permissions-Policy", "camera=(), microphone=(), geolocation=(), browsing-topics=()"]);
  if (status("coop") === "info") set.push(["Cross-Origin-Opener-Policy", "same-origin"]);
  if (bad("cookies")) notes.push("Cookies: add Secure; HttpOnly; SameSite=Lax (or Strict) where your app sets them.");
  if (status("https") === "fail") notes.unshift("Serve the site over HTTPS first (Cloudflare or Let's Encrypt), then add HSTS.");
  else if (bad("https")) notes.unshift("Redirect http:// to https:// with a 301.");

  return { set, hideVersions: bad("disclosure"), notes };
}

const q = (s: string) => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
const sq = (s: string) => s.replace(/\\/g, "\\\\").replace(/'/g, "\\'");

export function fixes(checks: Check[]): { fixes: Fix[]; notes: string[]; empty: boolean } {
  const p = plan(checks);
  const empty = p.set.length === 0 && !p.hideVersions;

  const nginx = [
    "# server { … } or location / { … }",
    ...p.set.map(([k, v]) => `add_header ${k} "${q(v)}" always;`),
    ...(p.hideVersions ? ["server_tokens off;", "# PHP: expose_php = Off in php.ini"] : []),
  ].join("\n");

  const next = [
    "// next.config.ts",
    "const securityHeaders = [",
    ...p.set.map(([k, v]) => `  { key: "${k}", value: "${q(v)}" },`),
    "];",
    "",
    "export default {",
    ...(p.hideVersions ? ["  poweredByHeader: false,"] : []),
    "  async headers() {",
    '    return [{ source: "/(.*)", headers: securityHeaders }];',
    "  },",
    "};",
  ].join("\n");

  const laravel = [
    "<?php // app/Http/Middleware/SecurityHeaders.php",
    "",
    "namespace App\\Http\\Middleware;",
    "",
    "use Closure;",
    "use Illuminate\\Http\\Request;",
    "",
    "class SecurityHeaders",
    "{",
    "    public function handle(Request $request, Closure $next)",
    "    {",
    "        $response = $next($request);",
    ...p.set.map(([k, v]) => `        $response->headers->set('${k}', '${sq(v)}');`),
    ...(p.hideVersions ? ["        $response->headers->remove('X-Powered-By');"] : []),
    "        return $response;",
    "    }",
    "}",
    "",
    "// bootstrap/app.php",
    "// ->withMiddleware(fn ($middleware) => $middleware->append(\\App\\Http\\Middleware\\SecurityHeaders::class))",
  ].join("\n");

  const cloudflare = [
    "# _headers (Cloudflare Pages, or Workers static assets)",
    "/*",
    ...p.set.map(([k, v]) => `  ${k}: ${v}`),
    ...(p.hideVersions ? ["  ! X-Powered-By"] : []),
  ].join("\n");

  return {
    fixes: [
      { stack: "nginx", label: "Nginx", code: nginx },
      { stack: "next", label: "Next.js", code: next },
      { stack: "laravel", label: "Laravel", code: laravel },
      { stack: "cloudflare", label: "Cloudflare", code: cloudflare },
    ],
    notes: p.notes,
    empty,
  };
}
