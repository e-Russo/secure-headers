<a href="https://secure.emanuele.app/#gh-dark-mode-only"><img alt="secure-headers" src="https://header.emanuele.app/header.svg?title=Secure%7CHeaders&left=SECURE-HEADERS&center=HEADER%20SCANNER&tag=Fewer%20holes%2C%20it%20seems.&footer_left=OWASP%20%2F%20DEVSECOPS&footer_right=(01)%20SCAN%20%20%20(02)%20FIX%20%20%20(03)%20CI%20%20%20(04)%20BADGE%20%20%20(05)%20LIMITS%20%20%20(06)%20SELF-HOST#gh-dark-mode-only" width="100%"></a>
<a href="https://secure.emanuele.app/#gh-light-mode-only"><img alt="secure-headers" src="https://header.emanuele.app/header.svg?title=Secure%7CHeaders&left=SECURE-HEADERS&center=HEADER%20SCANNER&tag=Fewer%20holes%2C%20it%20seems.&footer_left=OWASP%20%2F%20DEVSECOPS&footer_right=(01)%20SCAN%20%20%20(02)%20FIX%20%20%20(03)%20CI%20%20%20(04)%20BADGE%20%20%20(05)%20LIMITS%20%20%20(06)%20SELF-HOST&theme=light#gh-light-mode-only" width="100%"></a>

<br>

<p align="center"><a href="https://secure.emanuele.app"><img alt="Scanning a site, reading the grade and copying the fix" src="assets/demo.gif" width="100%"></a></p>

<br>

### <samp>(01) — SCAN</samp>

Check a site's security headers and get a grade from A+ to F, with a one-line reason for every check.<br>
Scan in the browser: **https://secure.emanuele.app**

<sub>CHECKS</sub><br>
HTTPS and http→https redirect / HSTS / Content-Security-Policy (unsafe-inline, unsafe-eval, wildcards, report-only) / X-Content-Type-Options / clickjacking (frame-ancestors, X-Frame-Options) / Referrer-Policy / Permissions-Policy / Cross-Origin-Opener-Policy / cookie flags / version disclosure / risky CORS

<br>

### <samp>(02) — FIX</samp>

Every failed check turns into copy-paste config for **Nginx**, **Next.js**, **Laravel** and **Cloudflare** (`_headers`).<br>
A missing CSP ships as `Content-Security-Policy-Report-Only`, so nothing breaks while you tune it.

<br>

### <samp>(03) — CI</samp>

Fail a workflow when the grade drops:

```yaml
- uses: e-Russo/secure-headers@v1
  with:
    url: https://example.com
    min-grade: A
```

Failed and weak checks show up as warnings in the run. The grade is also an output: `steps.<id>.outputs.grade`.

<br>

### <samp>(04) — BADGE & API</samp>

```html
<a href="https://secure.emanuele.app/?url=example.com"><img alt="Security headers grade" src="https://secure.emanuele.app/badge.svg?url=example.com"></a>
```

`GET /api/scan?url=example.com` returns the full report as JSON. Add `&theme=light` to the badge for light backgrounds.

<br>

### <samp>(05) — LIMITS</samp>

Only public http(s) URLs on standard ports; redirects are followed up to five hops. Page bodies are never read or stored.<br>
Results are cached for 10 minutes (badges for an hour) and scans are rate limited per IP.

<br>

### <samp>(06) — SELF-HOST</samp>

```sh
npm install
npm test
npx wrangler deploy   # edit the route in wrangler.jsonc first
```

<br>

---

<sub>© 2026 Arsenic Acid · MIT License</sub>
