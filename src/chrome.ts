// Shared page chrome for the emanuele.app projects (index, readme-header, secure-headers): keep this file
// identical across repos. Top bar, hero title with dot grid, section labels and footer use the same sizes everywhere.

export const CHROME_CSS = `
:root { color-scheme: light dark; --fg: #111; --muted: #6e7781; --line: #d0d7de; --bg: #fff; --mono: ui-monospace, "SF Mono", Menlo, monospace; }
@media (prefers-color-scheme: dark) { :root { --fg: #e6edf3; --muted: #8b949e; --line: #30363d; --bg: #0d1117; } }
* { box-sizing: border-box; margin: 0; padding: 0; }
html { -webkit-text-size-adjust: 100%; }
body { min-height: 100svh; display: flex; flex-direction: column; padding: clamp(20px, 4vw, 48px); background: var(--bg); color: var(--fg); font: 15px/1.5 "Helvetica Neue", Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; }
main { flex: 1; width: 100%; max-width: 1200px; margin: 0 auto; }
a { color: inherit; text-decoration: none; }
.bar { display: grid; grid-template-columns: 1fr auto 1fr; gap: 16px; font-size: 11px; letter-spacing: .14em; color: var(--muted); padding-bottom: 14px; border-bottom: 1px solid var(--line); }
.bar :nth-child(2) { text-align: center; } .bar :nth-child(3) { text-align: right; }
.bar a:hover { color: var(--fg); }
.hero { display: grid; grid-template-columns: 1fr auto; align-items: start; gap: 32px; margin: clamp(40px, 7vw, 88px) 0 clamp(40px, 6vw, 72px); }
h1 { font-weight: 300; font-size: clamp(52px, 8.5vw, 112px); line-height: .88; letter-spacing: -.05em; }
h1 i { font-style: normal; color: var(--muted); }
.grid { align-self: end; width: clamp(120px, 22vw, 270px); aspect-ratio: 9 / 4; background: radial-gradient(circle, var(--fg) 1.6px, transparent 2px) 0 0 / 30px 30px; opacity: .5;
  -webkit-mask: linear-gradient(100deg, #0003 30%, #000 50%, #0003 70%) 0 0 / 300% 100%; mask: linear-gradient(100deg, #0003 30%, #000 50%, #0003 70%) 0 0 / 300% 100%; animation: wave 4.8s linear infinite; }
@keyframes wave { from { -webkit-mask-position: 100% 0; mask-position: 100% 0; } to { -webkit-mask-position: -50% 0; mask-position: -50% 0; } }
@media (prefers-reduced-motion: reduce) { .grid { animation: none; } }
h2 { font-family: var(--mono); font-size: 12px; font-weight: 400; letter-spacing: .06em; color: var(--muted); margin: 0 0 16px; }
section + section { margin-top: clamp(40px, 6vw, 72px); }
footer { width: 100%; max-width: 1200px; margin: clamp(64px, 10vw, 120px) auto 0; padding-top: 14px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; gap: 16px; font-size: 11px; letter-spacing: .14em; color: var(--muted); }
footer a:hover { color: var(--fg); }
.back { display: inline-block; font-size: 12px; letter-spacing: .14em; color: var(--muted); border-bottom: 1px solid var(--line); padding-bottom: 4px; }
.back:hover { color: var(--fg); border-bottom-color: var(--fg); }
@media (max-width: 720px) { .hero { grid-template-columns: 1fr; } .grid { display: none; } .bar :nth-child(2) { display: none; } .bar { grid-template-columns: 1fr 1fr; } }
`;

export const bar = (left: string, center: string, right: string | number) =>
  `<header class="bar"><span>${left}</span><span>${center}</span><span>${right}</span></header>`;

export const BACK_TO_INDEX = `<a href="https://emanuele.app">← BACK TO INDEX</a>`;

export const hero = (titleHtml: string) => `<div class="hero"><h1>${titleHtml}<i>.</i></h1><div class="grid" aria-hidden="true"></div></div>`;

export const footer = (year: number, link: { label: string; href: string }, license = true) =>
  `<footer><span>© ${year} Arsenic Acid${license ? " · MIT License" : ""}</span><a href="${link.href}">${link.label}</a></footer>`;
