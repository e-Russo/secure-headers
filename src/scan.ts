// Fetches a public URL and collects its response headers; the body is never read or returned.
// Guards against use as an open proxy: http(s) only, standard ports, no local or private hosts,
// redirects followed by hand (max 5, each re-validated), 8 s timeout per hop.

import { analyze, type Analysis } from "./checks.ts";

export interface Report extends Analysis {
  url: string;
  finalUrl: string;
  status: number;
  redirects: string[];
  headers: Record<string, string>;
  scannedAt: string;
}

export class ScanError extends Error {}

const MAX_REDIRECTS = 5;
const TIMEOUT_MS = 8000;
const UA = "Mozilla/5.0 (compatible; secure-headers/1.0; +https://secure.emanuele.app)";

const PRIVATE_V4 = [/^0\./, /^10\./, /^127\./, /^169\.254\./, /^172\.(1[6-9]|2\d|3[01])\./, /^192\.168\./, /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./, /^22[4-9]\.|^2[3-5]\d\./];

export function normalizeTarget(raw: string): URL {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) throw new ScanError("Enter a URL.");
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    throw new ScanError("That doesn't look like a URL.");
  }
  assertPublic(url);
  url.hash = "";
  return url;
}

export function assertPublic(url: URL): void {
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new ScanError("Only http and https URLs can be scanned.");
  if (url.username || url.password) throw new ScanError("URLs with credentials can't be scanned.");
  if (url.port && !["80", "443", "8080", "8443"].includes(url.port)) throw new ScanError("Only standard web ports can be scanned.");
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host.includes(":")) throw new ScanError("IPv6 addresses can't be scanned; use a domain name.");
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    if (PRIVATE_V4.some((r) => r.test(host))) throw new ScanError("Private and local addresses can't be scanned.");
    return;
  }
  if (!host.includes(".") || /(^|\.)(localhost|local|internal|lan|home|corp|intranet)$/.test(host)) {
    throw new ScanError("Only public domain names can be scanned.");
  }
}

function lowerHeaders(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  headers.forEach((value, key) => {
    if (key !== "set-cookie") out[key.toLowerCase()] = value;
  });
  return out;
}

async function hop(url: URL): Promise<Response> {
  try {
    return await fetch(url.toString(), {
      method: "GET",
      redirect: "manual",
      headers: { "User-Agent": UA, Accept: "text/html,*/*;q=0.8" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (e) {
    throw new ScanError(e instanceof Error && e.name === "TimeoutError" ? "The site took too long to answer." : "Couldn't reach the site.");
  }
}

async function follow(start: URL): Promise<{ res: Response; url: URL; redirects: string[] }> {
  let url = start;
  const redirects: string[] = [];
  for (let i = 0; ; i++) {
    const res = await hop(url);
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      await res.body?.cancel();
      if (i >= MAX_REDIRECTS) throw new ScanError("Too many redirects.");
      redirects.push(url.toString());
      url = new URL(location, url);
      assertPublic(url);
      continue;
    }
    return { res, url, redirects };
  }
}

async function httpRedirectsToHttps(target: URL): Promise<boolean | null> {
  if (target.protocol !== "https:") return null;
  const plain = new URL(target);
  plain.protocol = "http:";
  if (plain.port === "443") plain.port = "";
  try {
    const res = await fetch(plain.toString(), { redirect: "manual", headers: { "User-Agent": UA }, signal: AbortSignal.timeout(TIMEOUT_MS) });
    await res.body?.cancel();
    const location = res.headers.get("location");
    return res.status >= 300 && res.status < 400 && !!location && new URL(location, plain).protocol === "https:";
  } catch {
    return null;
  }
}

export async function scan(target: URL): Promise<Report> {
  const [{ res, url, redirects }, upgrade] = await Promise.all([follow(target), httpRedirectsToHttps(target)]);
  await res.body?.cancel();
  const headers = lowerHeaders(res.headers);
  const cookies = res.headers.getSetCookie();
  const analysis = analyze({ finalUrl: url.toString(), headers, cookies, httpRedirectsToHttps: upgrade });
  return {
    url: target.toString(),
    finalUrl: url.toString(),
    status: res.status,
    redirects,
    headers,
    scannedAt: new Date().toISOString(),
    ...analysis,
  };
}
