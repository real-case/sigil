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
    // An arc around a label is not a mark that the label has to fit on.
    name: "SVG label on a filled shape and inside an arc",
    rule: "svg-cut-text",
    seeded: svg(`<g><path d="M20 90 A35 35 0 0 1 90 90" fill="#fff"/><text x="55" y="80" text-anchor="middle" fill="#111">Infrastructure</text></g>`),
    clean: svg(`<g><path d="M20 90 A35 35 0 0 1 90 90" fill="none" stroke="#111"/><text x="55" y="80" text-anchor="middle" fill="#111">Infrastructure</text></g>`),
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
    clean: `${buttons(6)}<div style="display:none">${buttons(3)}</div>`,
  },
  {
    name: "Low-contrast HTML text",
    rule: "contrast",
    seeded: `<p style="color:#999">Muted caption</p>`,
    clean: `<p style="color:#595959">Muted caption</p>`,
  },
  {
    name: "SVG text covered by a stroke",
    rule: "svg-contrast",
    seeded: svg(`<rect width="200" height="60" fill="#5af"/><g stroke="#fff"><text x="10" y="34" fill="#111">January</text></g>`),
    clean: svg(`<rect width="200" height="60" fill="#5af"/><g stroke="#fff"><text x="10" y="34" fill="#111" stroke="none">January</text></g>`),
  },
  {
    // A halo replaces what is behind the glyphs, unless it is painted over them.
    name: "SVG text with a halo",
    rule: "svg-contrast",
    seeded: svg(`<rect width="200" height="60" fill="#146"/><text x="10" y="34" fill="#111">January</text>`),
    clean: svg(`<rect width="200" height="60" fill="#146"/><text x="10" y="34" fill="#111" stroke="#fff" stroke-width="3" style="paint-order:stroke">January</text>`),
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
    name: "Low contrast on a gradient mark",
    rule: "svg-contrast",
    seeded: svg(`<defs><linearGradient id="g"><stop stop-color="#111"/><stop offset="1" stop-color="#333"/></linearGradient></defs><rect width="120" height="60" fill="url(#g)"/><text x="10" y="34" fill="#111">Label</text>`),
    clean: svg(`<defs><linearGradient id="g"><stop stop-color="#eee"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><rect width="120" height="60" fill="url(#g)"/><text x="10" y="34" fill="#111">Label</text>`),
  },
  {
    name: "Low-contrast part of an SVG label",
    rule: "svg-contrast",
    seeded: svg(`<text x="10" y="34" fill="#111">Total <tspan fill="#ccc">42</tspan></text>`),
    clean: svg(`<text x="10" y="34" fill="#111">Total <tspan fill="#444">42</tspan></text>`),
  },
  {
    // axe does not decide either of these two.
    name: "Low-contrast HTML text on a gradient",
    rule: "contrast",
    seeded: `<p style="color:#ccc;background:linear-gradient(#fff,#eee)">Muted caption</p>`,
    clean: `<p style="color:#444;background:linear-gradient(#fff,#eee)">Muted caption</p>`,
  },
  {
    name: "Low-contrast symbol",
    rule: "contrast",
    seeded: `<span style="color:#ccc">▲</span>`,
    clean: `<span style="color:#444">▲</span>`,
  },
  {
    name: "Label shortened to a letter",
    rule: "shortened-text",
    seeded: svg(`<g role="button" tabindex="0" aria-label="Infrastructure: 42"><text x="10" y="34" fill="#111">I…</text></g>`),
    clean: svg(`<g role="button" tabindex="0" aria-label="Infrastructure: 42"><text x="10" y="34" fill="#111">Infr…</text></g>`),
  },
  {
    name: "Shortened label that only resembles another word",
    rule: "shortened-text",
    seeded: svg(`<g role="button" tabindex="0" aria-label="Reinfrastructure: 42"><text x="10" y="34" fill="#111">infra…</text></g>`),
    clean: svg(`<g role="button" tabindex="0" aria-label="All infrastructure: 42"><text x="10" y="34" fill="#111">infra…</text></g>`),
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
