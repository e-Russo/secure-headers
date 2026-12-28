// Playground: scan form, results and per-stack fixes. Scanned header values are attacker-controlled, so the
// script renders every value with textContent only; the inline script runs under a per-request CSP nonce.

import { FAVICON_LINK, STYLE } from "./theme.ts";

export function playground(origin: string, nonce: string, year: number): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>secure-headers</title>
<meta name="description" content="Check a site's security headers and get copy-paste fixes for Nginx, Next.js, Laravel and Cloudflare.">
${FAVICON_LINK}
<style>${STYLE}
  form.scan { display: flex; gap: 16px; align-items: end; }
  form.scan label { flex: 1; }
  form.scan input { width: 100%; padding: 10px 0; border: 0; border-bottom: 1px solid var(--line); background: transparent; color: var(--fg); font: inherit; font-size: clamp(18px, 2.4vw, 24px); font-weight: 300; outline: none; border-radius: 0; }
  form.scan input:focus { border-bottom-color: var(--fg); }
  .btn { padding: 12px 20px; border: 1px solid var(--fg); background: var(--fg); color: var(--bg); font: inherit; font-size: 12px; letter-spacing: .12em; cursor: pointer; }
  .btn:disabled { opacity: .4; cursor: default; }
  .btn.ghost { background: transparent; color: var(--fg); }
  .msg { margin-top: 16px; font-size: 13px; color: var(--muted); min-height: 20px; }
  .summary { display: grid; grid-template-columns: auto 1fr; gap: 32px; align-items: end; }
  .grade { font-weight: 300; font-size: clamp(96px, 16vw, 200px); line-height: .8; letter-spacing: -.05em; }
  .grade i { font-style: normal; color: var(--muted); }
  .meta { font-size: 13px; color: var(--muted); display: grid; gap: 4px; overflow-wrap: anywhere; }
  .meta b { color: var(--fg); font-weight: 400; }
  ul.checks { list-style: none; border-top: 1px solid var(--line); }
  ul.checks li { display: grid; grid-template-columns: 64px minmax(0, 1fr) minmax(0, 1.4fr); gap: 8px 24px; padding: 18px 0; border-bottom: 1px solid var(--line); }
  .st { font-family: var(--mono); font-size: 11px; letter-spacing: .06em; padding-top: 3px; }
  .st.fail { color: var(--fg); font-weight: 700; } .st.warn { color: var(--fg); } .st.pass, .st.info { color: var(--muted); }
  .ct { font-size: 17px; font-weight: 300; }
  .cm { color: var(--muted); font-size: 14px; }
  .cv { grid-column: 3; font-family: var(--mono); font-size: 12px; color: var(--muted); overflow-wrap: anywhere; }
  .tabs { display: flex; gap: 0; border-bottom: 1px solid var(--line); margin-bottom: 0; flex-wrap: wrap; }
  .tab { padding: 10px 16px; border: 0; background: transparent; color: var(--muted); font: inherit; font-size: 12px; letter-spacing: .1em; cursor: pointer; border-bottom: 1px solid transparent; margin-bottom: -1px; }
  .tab[aria-selected="true"] { color: var(--fg); border-bottom-color: var(--fg); }
  pre { margin: 0; padding: 20px; border: 1px solid var(--line); border-top: 0; overflow-x: auto; font: 13px/1.6 var(--mono); white-space: pre; }
  .notes { margin: 16px 0 0; padding-left: 18px; color: var(--muted); font-size: 13px; display: grid; gap: 6px; }
  .snippet { font: 12px/1.6 var(--mono); color: var(--muted); overflow-wrap: anywhere; }
  .hidden { display: none !important; }
  @media (max-width: 720px) {
    form.scan { flex-direction: column; align-items: stretch; }
    .summary { grid-template-columns: 1fr; gap: 16px; }
    ul.checks li { grid-template-columns: 52px 1fr; }
    .cm, .cv { grid-column: 2; }
  }
</style>
</head>
<body>
<main>
  <header class="bar"><span>SECURE-HEADERS</span><span>HEADER SCANNER</span><span>${year}</span></header>
  <div class="hero"><h1>Secure<br>headers<i>.</i></h1><div class="grid" aria-hidden="true"></div></div>

  <section>
    <h2>(01) — SCAN</h2>
    <form class="scan" id="f">
      <label><span class="lbl">Website URL</span><input name="url" placeholder="example.com" autocomplete="url" inputmode="url" required></label>
      <button class="btn" id="go">SCAN</button>
    </form>
    <p class="msg" id="msg" role="status"></p>
  </section>

  <div id="out" class="hidden">
    <section>
      <h2>(02) — RESULT</h2>
      <div class="summary"><div class="grade" id="grade"></div><div class="meta" id="meta"></div></div>
    </section>
    <section>
      <h2>(03) — CHECKS</h2>
      <ul class="checks" id="checks"></ul>
    </section>
    <section id="fixsec">
      <h2>(04) — FIX</h2>
      <div class="tabs" role="tablist" id="tabs"></div>
      <pre id="code"></pre>
      <button class="btn ghost" id="copy" type="button" style="margin-top:12px">COPY</button>
      <ul class="notes" id="notes"></ul>
    </section>
    <section>
      <h2>(05) — BADGE</h2>
      <p class="snippet" id="badge"></p>
    </section>
  </div>
</main>
<footer><span>© ${year} Arsenic Acid · MIT License</span><a href="https://github.com/e-Russo/secure-headers">SOURCE ON GITHUB</a></footer>
<script nonce="${nonce}">
  const origin = ${JSON.stringify(origin)};
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  let fixes = [];

  function showFix(i) {
    [...$("tabs").children].forEach((t, j) => t.setAttribute("aria-selected", String(i === j)));
    $("code").textContent = fixes[i].code;
  }

  function render(r) {
    $("grade").replaceChildren(document.createTextNode(r.grade), el("i", null, "."));
    const meta = [["Scanned", r.finalUrl], ["Status", String(r.status)], ["Score", r.score + " / 100"]];
    if (r.redirects.length) meta.push(["Redirects", String(r.redirects.length)]);
    $("meta").replaceChildren(...meta.map(([k, v]) => { const d = el("div"); d.append(k + " ", el("b", null, v)); return d; }));
    $("checks").replaceChildren(...r.checks.map((c) => {
      const li = el("li");
      li.append(el("span", "st " + c.status, c.status.toUpperCase()), el("span", "ct", c.title), el("span", "cm", c.message));
      if (c.value) li.append(el("span", "cv", c.value));
      return li;
    }));
    fixes = r.fix.fixes;
    $("fixsec").classList.toggle("hidden", r.fix.empty && r.fix.notes.length === 0);
    $("tabs").replaceChildren(...fixes.map((f, i) => { const b = el("button", "tab", f.label.toUpperCase()); b.type = "button"; b.setAttribute("role", "tab"); b.addEventListener("click", () => showFix(i)); return b; }));
    showFix(0);
    $("notes").replaceChildren(...r.fix.notes.map((n) => el("li", null, n)));
    const u = encodeURIComponent(r.url);
    $("badge").textContent = '<a href="' + origin + '/?url=' + u + '"><img alt="Security headers grade" src="' + origin + '/badge.svg?url=' + u + '"></a>';
    $("out").classList.remove("hidden");
  }

  async function run(url) {
    $("go").disabled = true; $("msg").textContent = "Scanning…";
    try {
      const res = await fetch("/api/scan?url=" + encodeURIComponent(url));
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Scan failed.");
      render(data); $("msg").textContent = "";
      history.replaceState(null, "", "/?url=" + encodeURIComponent(url));
    } catch (e) {
      $("msg").textContent = e.message; $("out").classList.add("hidden");
    } finally { $("go").disabled = false; }
  }

  $("f").addEventListener("submit", (e) => { e.preventDefault(); run($("f").elements.url.value); });
  $("copy").addEventListener("click", async (e) => {
    await navigator.clipboard.writeText($("code").textContent);
    e.target.textContent = "COPIED"; setTimeout(() => (e.target.textContent = "COPY"), 1500);
  });
  const initial = new URLSearchParams(location.search).get("url");
  if (initial) { $("f").elements.url.value = initial; run(initial); }
</script>
</body>
</html>
`;
}
