// Grades a response's security headers. Pure: takes lowercased headers and Set-Cookie lines, returns checks,
// a 0–100 score and a letter grade. Penalties follow OWASP Secure Headers guidance; `info` never costs points.

export type Status = "pass" | "warn" | "fail" | "info";

export interface Check {
  id: string;
  title: string;
  status: Status;
  value: string | null;
  message: string;
  penalty: number;
}

export interface ScanInput {
  finalUrl: string;
  headers: Record<string, string>;
  cookies: string[];
  httpRedirectsToHttps: boolean | null;
}

export interface Analysis {
  checks: Check[];
  score: number;
  grade: string;
}

const HSTS_MIN = 15552000;

function check(id: string, title: string, status: Status, value: string | null, message: string, penalty = 0): Check {
  return { id, title, status, value, message, penalty: status === "pass" || status === "info" ? 0 : penalty };
}

export function parseCsp(value: string): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const part of value.split(";")) {
    const [name, ...sources] = part.trim().split(/\s+/);
    if (name && !map.has(name.toLowerCase())) map.set(name.toLowerCase(), sources);
  }
  return map;
}

function cspCheck(h: Record<string, string>): Check {
  const enforced = h["content-security-policy"];
  const reportOnly = h["content-security-policy-report-only"];
  if (!enforced && reportOnly) {
    return check("csp", "Content-Security-Policy", "warn", reportOnly, "Only Report-Only is set: violations are reported but nothing is blocked.", 15);
  }
  if (!enforced) return check("csp", "Content-Security-Policy", "fail", null, "Missing. A CSP is the main defence against XSS and data injection.", 25);

  const csp = parseCsp(enforced);
  const script = csp.get("script-src") ?? csp.get("default-src");
  const issues: string[] = [];
  let penalty = 0;

  if (!script) {
    issues.push("no script-src or default-src, so scripts are unrestricted");
    penalty += 15;
  } else {
    const strict = script.some((s) => /^'(nonce-|sha(256|384|512)-)/.test(s) || s === "'strict-dynamic'");
    if (script.includes("'unsafe-inline'") && !strict) {
      issues.push("'unsafe-inline' in scripts without nonce or hash");
      penalty += 10;
    }
    if (script.includes("'unsafe-eval'")) {
      issues.push("'unsafe-eval' allows eval()");
      penalty += 5;
    }
    if (script.some((s) => s === "*" || s === "http:" || s === "https:" || s === "data:")) {
      issues.push("scripts allowed from any origin (*, http:, https: or data:)");
      penalty += 10;
    }
  }
  const objectSrc = csp.get("object-src") ?? csp.get("default-src");
  if (!objectSrc || !objectSrc.includes("'none'")) {
    issues.push("object-src is not 'none'");
    penalty += 2;
  }
  if (!csp.has("base-uri")) {
    issues.push("no base-uri");
    penalty += 1;
  }

  if (issues.length === 0) return check("csp", "Content-Security-Policy", "pass", enforced, "Set and restrictive.");
  return check("csp", "Content-Security-Policy", "warn", enforced, `Set, but weak: ${issues.join("; ")}.`, Math.min(penalty, 20));
}

function hstsCheck(h: Record<string, string>, https: boolean): Check {
  const v = h["strict-transport-security"];
  if (!https) return check("hsts", "Strict-Transport-Security", "fail", v ?? null, "The site is not served over HTTPS, so HSTS cannot apply.", 20);
  if (!v) return check("hsts", "Strict-Transport-Security", "fail", null, "Missing. Browsers may still try plain HTTP first.", 20);
  const maxAge = Number(/max-age\s*=\s*"?(\d+)/i.exec(v)?.[1] ?? 0);
  if (maxAge < HSTS_MIN) return check("hsts", "Strict-Transport-Security", "warn", v, `max-age is ${maxAge}s; use at least 6 months (one year is common).`, 8);
  const sub = /includesubdomains/i.test(v);
  return check("hsts", "Strict-Transport-Security", "pass", v, sub ? "Set, with includeSubDomains." : "Set. Consider includeSubDomains.");
}

export function analyze(input: ScanInput): Analysis {
  const h = input.headers;
  const https = input.finalUrl.startsWith("https://");
  const checks: Check[] = [];

  checks.push(
    !https
      ? check("https", "HTTPS", "fail", input.finalUrl, "Served over plain HTTP.", 30)
      : input.httpRedirectsToHttps === false
        ? check("https", "HTTPS", "warn", input.finalUrl, "Served over HTTPS, but http:// does not redirect to it.", 8)
        : check("https", "HTTPS", "pass", input.finalUrl, input.httpRedirectsToHttps ? "Served over HTTPS; http:// redirects to it." : "Served over HTTPS."),
  );
  checks.push(hstsCheck(h, https));
  checks.push(cspCheck(h));

  const xcto = h["x-content-type-options"];
  checks.push(
    xcto?.toLowerCase().trim() === "nosniff"
      ? check("xcto", "X-Content-Type-Options", "pass", xcto, "Set to nosniff.")
      : check("xcto", "X-Content-Type-Options", "fail", xcto ?? null, "Should be nosniff, so browsers don't guess content types.", 10),
  );

  const frameAncestors = h["content-security-policy"] ? parseCsp(h["content-security-policy"]).get("frame-ancestors") : undefined;
  const xfo = h["x-frame-options"];
  checks.push(
    frameAncestors
      ? check("framing", "Clickjacking protection", "pass", `frame-ancestors ${frameAncestors.join(" ")}`, "Controlled by CSP frame-ancestors.")
      : xfo && /^(deny|sameorigin)$/i.test(xfo.trim())
        ? check("framing", "Clickjacking protection", "pass", `X-Frame-Options: ${xfo}`, "Controlled by X-Frame-Options.")
        : check("framing", "Clickjacking protection", "fail", xfo ?? null, "Pages can be framed by any site. Set CSP frame-ancestors or X-Frame-Options.", 15),
  );

  const ref = h["referrer-policy"];
  checks.push(
    !ref
      ? check("referrer", "Referrer-Policy", "warn", null, "Missing. Browsers default to strict-origin-when-cross-origin, but set it explicitly.", 3)
      : /unsafe-url|no-referrer-when-downgrade/i.test(ref)
        ? check("referrer", "Referrer-Policy", "warn", ref, "Leaks full URLs to other sites.", 5)
        : check("referrer", "Referrer-Policy", "pass", ref, "Set."),
  );

  const perm = h["permissions-policy"];
  checks.push(
    perm
      ? check("permissions", "Permissions-Policy", "pass", perm, "Set.")
      : check("permissions", "Permissions-Policy", "warn", null, "Missing. Turn off browser features you don't use (camera, microphone, geolocation…).", 5),
  );

  const coop = h["cross-origin-opener-policy"];
  checks.push(
    coop
      ? check("coop", "Cross-Origin-Opener-Policy", coop.includes("same-origin") ? "pass" : "info", coop, "Set.")
      : check("coop", "Cross-Origin-Opener-Policy", "info", null, "Not set. same-origin isolates your window from cross-origin popups."),
  );

  const weak = input.cookies
    .map((c) => {
      const name = c.split("=")[0]!.trim();
      const missing = ["Secure", "HttpOnly", "SameSite"].filter((flag) => !new RegExp(`;\\s*${flag}`, "i").test(c));
      return missing.length ? `${name} (no ${missing.join(", ")})` : "";
    })
    .filter(Boolean);
  checks.push(
    input.cookies.length === 0
      ? check("cookies", "Cookies", "info", null, "No cookies set on this response.")
      : weak.length === 0
        ? check("cookies", "Cookies", "pass", `${input.cookies.length} cookie(s)`, "All cookies are Secure, HttpOnly and SameSite.")
        : check("cookies", "Cookies", "warn", weak.join("; "), "Some cookies miss flags. Session cookies need Secure, HttpOnly and SameSite.", Math.min(5 * weak.length, 15)),
  );

  const leaks = [
    h["server"] && /\d/.test(h["server"]) ? `Server: ${h["server"]}` : "",
    h["x-powered-by"] ? `X-Powered-By: ${h["x-powered-by"]}` : "",
    h["x-aspnet-version"] ? `X-AspNet-Version: ${h["x-aspnet-version"]}` : "",
    h["x-aspnetmvc-version"] ? `X-AspNetMvc-Version: ${h["x-aspnetmvc-version"]}` : "",
  ].filter(Boolean);
  checks.push(
    leaks.length
      ? check("disclosure", "Information disclosure", "warn", leaks.join("; "), "Reveals software and versions, which helps attackers pick exploits.", 5)
      : check("disclosure", "Information disclosure", "pass", null, "No software versions exposed."),
  );

  const acao = h["access-control-allow-origin"];
  const creds = h["access-control-allow-credentials"]?.toLowerCase() === "true";
  checks.push(
    acao?.trim() === "*" && creds
      ? check("cors", "CORS", "fail", `${acao}, credentials: true`, "Any origin with credentials. Browsers reject it, but it signals a misconfiguration.", 10)
      : acao?.trim() === "*"
        ? check("cors", "CORS", "info", acao, "Any origin can read responses. Fine for public data, not for private APIs.")
        : check("cors", "CORS", "pass", acao ?? null, acao ? "Restricted to specific origins." : "No cross-origin access granted."),
  );

  const xss = h["x-xss-protection"];
  if (xss && !xss.trim().startsWith("0")) {
    checks.push(check("xxss", "X-XSS-Protection", "info", xss, "Deprecated: old browsers' filter could be abused. Remove it or set 0, and rely on CSP."));
  }

  const score = Math.max(0, 100 - checks.reduce((sum, c) => sum + c.penalty, 0));
  return { checks, score, grade: grade(score, checks) };
}

export function grade(score: number, checks: Check[]): string {
  if (checks.some((c) => c.id === "https" && c.status === "fail")) return "F";
  if (score >= 95 && checks.every((c) => c.status !== "fail")) return "A+";
  if (score >= 85) return "A";
  if (score >= 70) return "B";
  if (score >= 55) return "C";
  if (score >= 40) return "D";
  return "F";
}
