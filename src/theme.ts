// Shared look with emanuele.app and readme-header: system fonts, hairlines, light/dark by color scheme.

export const STYLE = `
:root { color-scheme: light dark; --fg: #111; --muted: #6e7781; --line: #d0d7de; --bg: #fff; --mono: ui-monospace, "SF Mono", Menlo, monospace; }
@media (prefers-color-scheme: dark) { :root { --fg: #e6edf3; --muted: #8b949e; --line: #30363d; --bg: #0d1117; } }
* { box-sizing: border-box; margin: 0; padding: 0; }
html { -webkit-text-size-adjust: 100%; }
body { min-height: 100svh; display: flex; flex-direction: column; padding: clamp(20px, 4vw, 48px); background: var(--bg); color: var(--fg); font: 15px/1.5 "Helvetica Neue", Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; }
main { flex: 1; width: 100%; max-width: 1200px; margin: 0 auto; }
a { color: inherit; text-decoration: none; }
.bar { display: grid; grid-template-columns: 1fr auto 1fr; font-size: 11px; letter-spacing: .14em; color: var(--muted); padding-bottom: 14px; border-bottom: 1px solid var(--line); }
.bar :nth-child(2) { text-align: center; } .bar :nth-child(3) { text-align: right; }
.hero { display: grid; grid-template-columns: 1fr auto; align-items: end; gap: 32px; margin: clamp(48px, 9vw, 112px) 0 clamp(40px, 7vw, 88px); }
h1 { font-weight: 300; font-size: clamp(64px, 12vw, 168px); line-height: .86; letter-spacing: -.05em; }
h1 i { font-style: normal; color: var(--muted); }
.grid { width: clamp(120px, 24vw, 300px); aspect-ratio: 2 / 1; background: radial-gradient(circle, var(--fg) 1.6px, transparent 2px) 0 0 / 30px 30px; opacity: .5;
  -webkit-mask: linear-gradient(100deg, #0003 30%, #000 50%, #0003 70%) 0 0 / 300% 100%; mask: linear-gradient(100deg, #0003 30%, #000 50%, #0003 70%) 0 0 / 300% 100%; animation: wave 4.8s linear infinite; }
@keyframes wave { from { -webkit-mask-position: 100% 0; mask-position: 100% 0; } to { -webkit-mask-position: -50% 0; mask-position: -50% 0; } }
@media (prefers-reduced-motion: reduce) { .grid { animation: none; } }
h2 { font-family: var(--mono); font-size: 12px; font-weight: 400; letter-spacing: .06em; color: var(--muted); margin: 0 0 16px; }
section + section, #out { margin-top: clamp(40px, 6vw, 72px); }
.lbl { display: block; font-size: 12px; color: var(--muted); margin-bottom: 6px; }
footer { width: 100%; max-width: 1200px; margin: clamp(64px, 10vw, 120px) auto 0; padding-top: 14px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; gap: 16px; font-size: 11px; letter-spacing: .14em; color: var(--muted); }
footer a:hover { color: var(--fg); }
.back { display: inline-block; font-size: 12px; letter-spacing: .14em; color: var(--muted); border-bottom: 1px solid var(--line); padding-bottom: 4px; }
.back:hover { color: var(--fg); border-bottom-color: var(--fg); }
@media (max-width: 720px) { .hero { grid-template-columns: 1fr; } .grid { display: none; } .bar :nth-child(2) { display: none; } .bar { grid-template-columns: 1fr 1fr; } }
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
  <header class="bar"><span>SECURE-HEADERS</span><span>NOT FOUND</span><span>${year}</span></header>
  <div class="hero"><h1>404<i>.</i></h1><div class="grid" aria-hidden="true"></div></div>
  <section><h2>THIS PAGE DOES NOT EXIST</h2><a class="back" href="/">← BACK TO THE SCANNER</a></section>
</main>
<footer><span>© ${year} Arsenic Acid</span><span>SECURE.EMANUELE.APP</span></footer>
</body>
</html>
`;
}
