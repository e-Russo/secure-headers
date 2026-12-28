// README badge with the grade, monochrome like readme-header. `grade` is one of a fixed set, never user text.

const THEMES = {
  dark: { bg: "#0d1117", fg: "#e6edf3", muted: "#8b949e", line: "#30363d" },
  light: { bg: "#ffffff", fg: "#111111", muted: "#6e7781", line: "#d0d7de" },
};

const GRADES = new Set(["A+", "A", "B", "C", "D", "F", "?"]);

export function badge(grade: string, theme: "dark" | "light"): string {
  const g = GRADES.has(grade) ? grade : "?";
  const t = THEMES[theme];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="196" height="28" viewBox="0 0 196 28" role="img" aria-label="Security headers: ${g}">
  <rect x="0.5" y="0.5" width="195" height="27" rx="4" fill="${t.bg}" stroke="${t.line}"/>
  <line x1="150.5" y1="1" x2="150.5" y2="27" stroke="${t.line}"/>
  <g font-family="'Helvetica Neue', Helvetica, Arial, sans-serif">
    <text x="12" y="18" font-size="10" letter-spacing="1.4" fill="${t.muted}">SECURITY HEADERS</text>
    <text x="173" y="19" font-size="14" font-weight="500" text-anchor="middle" fill="${t.fg}">${g}</text>
  </g>
</svg>
`;
}
