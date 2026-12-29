// Page styles and 404 for secure-headers, on top of the shared chrome.

import { BACK_TO_INDEX, bar, CHROME_CSS, footer, hero } from "./chrome.ts";

export const STYLE = `${CHROME_CSS}
#out { margin-top: clamp(40px, 6vw, 72px); }
.lbl { display: block; font-size: 12px; color: var(--muted); margin-bottom: 6px; }
`;

export const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><style>text{fill:#111}rect{fill:#fff}@media(prefers-color-scheme:dark){text{fill:#e6edf3}rect{fill:#0d1117}}</style><rect width="64" height="64" rx="14"/><text x="12" y="47" font-family="Helvetica Neue,Helvetica,Arial,sans-serif" font-size="44" font-weight="300">s.</text></svg>`;

export const FAVICON_LINK = `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`;

export function notFound(year: number): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>404 · secure-headers</title>
${FAVICON_LINK}
<style>${STYLE}</style>
</head>
<body>
<main>
  ${bar("SECURE-HEADERS", "NOT FOUND", BACK_TO_INDEX)}
  ${hero("404")}
  <section><h2>THIS PAGE DOES NOT EXIST</h2><a class="back" href="/">← BACK TO THE SCANNER</a></section>
</main>
${footer(year, { label: "SOURCE ON GITHUB", href: "https://github.com/e-Russo/secure-headers" })}
</body>
</html>
`;
}
