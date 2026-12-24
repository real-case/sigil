import type { Rule } from "./detectors.js";

/**
 * One seeded defect per detector, next to a clean copy of the same markup. The
 * seeded page must be reported under its own rule and no other; the clean copy
 * must report nothing. A detector that was never seen to fail proves nothing.
 */
export interface Fixture {
  name: string;
  rule: Rule;
  seeded: string;
  clean: string;
}

const svg = (body: string, width = 300) =>
  `<svg width="${width}" height="120" aria-label="Fixture chart">${body}</svg>`;
const buttons = (n: number) =>
  Array.from({ length: n }, (_, i) => `<button type="button">Item ${i + 1}</button>`).join("");

export const FIXTURES: Fixture[] = [
  {
    name: "HTML text cut by its box",
    rule: "cut-text",
    seeded: `<div style="width:40px;overflow:hidden;white-space:nowrap">Quarterly revenue</div>`,
    clean: `<div style="width:200px;overflow:hidden;white-space:nowrap">Quarterly revenue</div>`,
  },
  {
    name: "HTML text wider than the page",
    rule: "cut-text",
    seeded: `<div style="white-space:nowrap">${"Quarterly revenue ".repeat(12)}</div>`,
    clean: `<div style="white-space:nowrap;overflow-x:auto" tabindex="0">${"Quarterly revenue ".repeat(12)}</div>`,
  },
  {
    name: "Label squeezed to nothing",
    rule: "cut-text",
    seeded: `<div title="Infrastructure" style="width:8px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">Infrastructure</div>`,
    clean: `<div title="Infrastructure" style="width:60px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">Infrastructure</div>`,
  },
  {
    name: "SVG text wider than its mark",
    rule: "svg-cut-text",
    seeded: svg(`<g><rect x="10" y="10" width="50" height="40" fill="#fff"/><text x="14" y="34" fill="#111">Infrastructure</text></g>`),
    clean: svg(`<g><rect x="10" y="10" width="150" height="40" fill="#fff"/><text x="14" y="34" fill="#111">Infrastructure</text></g>`),
  },
  {
    name: "SVG text outside its chart",
    rule: "svg-cut-text",
    seeded: svg(`<text x="70" y="34" fill="#111">Infrastructure</text>`, 100),
    clean: svg(`<text x="5" y="34" fill="#111">Infrastructure</text>`, 150),
  },
  {
    name: "Overlapping labels",
    rule: "overlap",
    seeded: svg(`<text x="10" y="40" fill="#111">January</text><text x="40" y="44" fill="#111">February</text>`),
    clean: svg(`<text x="10" y="40" fill="#111">January</text><text x="90" y="44" fill="#111">February</text>`),
  },
  {
    // Upright boxes around tilted labels always intersect; the glyphs do not.
    name: "Overlapping tilted labels",
    rule: "overlap",
    seeded: svg(`<text x="40" y="100" transform="rotate(-45 40 100)" fill="#111">January</text><text x="46" y="100" transform="rotate(-45 46 100)" fill="#111">February</text>`),
    clean: svg(`<text x="40" y="100" transform="rotate(-45 40 100)" fill="#111">January</text><text x="70" y="100" transform="rotate(-45 70 100)" fill="#111">February</text>`),
  },
  {
    // An ellipsis ends the first label before the second one starts.
    name: "HTML labels in one row",
    rule: "overlap",
    seeded: `<div style="display:flex;width:90px"><span style="width:50px;flex:none;white-space:nowrap">Infrastructure</span><span>42.5K</span></div>`,
    clean: `<div style="display:flex;width:90px"><span title="Infrastructure" style="width:50px;flex:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Infrastructure</span><span>42.5K</span></div>`,
  },
  {
    name: "Height over budget",
    rule: "height",
    seeded: `<div style="height:721px">Tall</div>`,
    clean: `<div style="height:700px">Tall</div>`,
  },
  {
    name: "Seven tab stops",
    rule: "tab-stops",
    seeded: buttons(7),
    clean: buttons(6),
  },
  {
    name: "Low-contrast HTML text",
    rule: "contrast",
    seeded: `<p style="color:#999">Muted caption</p>`,
    clean: `<p style="color:#595959">Muted caption</p>`,
  },
  {
    // Same `color` in both copies: only the painted `fill` differs. The mark is
    // in oklch(), as the series tokens are.
    name: "Low-contrast SVG fill",
    rule: "svg-contrast",
    seeded: svg(`<rect x="0" y="0" width="120" height="60" fill="oklch(70% 0.12 250)"/><text x="10" y="34" fill="#fff" style="color:#111">Label</text>`),
    clean: svg(`<rect x="0" y="0" width="120" height="60" fill="oklch(45% 0.16 250)"/><text x="10" y="34" fill="#fff" style="color:#111">Label</text>`),
  },
  {
    name: "Label shortened in JavaScript",
    rule: "shortened-text",
    seeded: svg(`<text x="10" y="34" fill="#111">Infrastru…</text>`),
    clean: svg(`<g role="button" tabindex="0" aria-label="Infrastructure: 42"><text x="10" y="34" fill="#111">Infrastru…</text></g>`),
  },
  {
    name: "Label shortened in CSS",
    rule: "shortened-text",
    seeded: `<div style="width:60px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">Infrastructure</div>`,
    clean: `<div title="Infrastructure" style="width:60px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">Infrastructure</div>`,
  },
  {
    name: "Accessibility rule from axe",
    rule: "axe/button-name",
    seeded: `<button type="button"></button>`,
    clean: `<button type="button" aria-label="Copy"></button>`,
  },
];

export const fixturePage = (body: string) =>
  `<!doctype html><html lang="en"><head><title>Fixture</title></head>
<body style="margin:0;background:#fff;color:#111;font:14px/1.4 sans-serif"><main class="sigil-root">${body}</main></body></html>`;
