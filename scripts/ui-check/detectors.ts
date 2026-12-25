import type { AxeResults } from "axe-core";

/**
 * Layout, contrast and accessibility detectors for `npm run test:ui`.
 *
 * `detect` is serialised by Playwright and runs inside the page, so everything
 * it needs is declared inside it: a reference to module scope would compile and
 * then fail in the browser. axe has to be in the page already.
 */

export type Rule =
  | "cut-text"
  | "svg-cut-text"
  | "overlap"
  | "shortened-text"
  | "height"
  | "tab-stops"
  | "contrast"
  | "svg-contrast"
  | `axe/${string}`;

export interface Finding {
  rule: Rule;
  /** Where, as a label that survives a re-layout: never a coordinate. */
  element: string;
  /** What was seen, for the reader. Not part of a finding's identity. */
  detail: string;
}

export interface DetectOptions {
  /** A dashboard is judged tile by tile: its own height is their sum. */
  isDashboard: boolean;
  /** axe is the slowest detector. Without it, `contrast` and `axe/*` report nothing. */
  withAxe: boolean;
}

export async function detect({ isDashboard, withAxe }: DetectOptions): Promise<Finding[]> {
  const HEIGHT_BUDGET = 720;
  const HEIGHT_BUDGET_NARROW = 900;
  const NARROW_BELOW = 480;
  const MAX_TAB_STOPS = 6;
  const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
  /** Sub-pixel rounding and glyph side bearings, not a visible cut. */
  const MIN_HALO_PX = 2;
  const CUT_TOLERANCE = 1.5;
  /** Line boxes carry leading above and below the glyphs. */
  const LEADING_SHARE = 0.17;
  const OVERLAP_TOLERANCE = 1;
  /** A shortened label narrower than this shows an ellipsis and at most a letter. */
  const MIN_STEM_EM = 1.5;
  const MIN_STEM_CHARS = 3;

  type Point = { x: number; y: number };
  type Rgba = [number, number, number, number];
  interface Label {
    el: Element;
    text: string;
    isSvg: boolean;
    /** One quad per line, so rotated SVG text keeps its true outline. */
    quads: Point[][];
  }

  const findings: Finding[] = [];
  const report = (rule: Rule, el: Element, detail: string) =>
    findings.push({ rule, element: describe(el), detail });

  const allRoots = [...document.querySelectorAll(".sigil-root")];
  const units = isDashboard
    ? allRoots.filter((r) => r.parentElement?.closest(".sigil-root"))
    : allRoots.filter((r) => !r.parentElement?.closest(".sigil-root"));

  function describe(el: Element): string {
    const own = (e: Element) => {
      const cls = [...e.classList].find((c) => /^(sigil|recharts)-/.test(c));
      return cls ? `.${cls}` : e.tagName.toLowerCase();
    };
    const parts = [own(el)];
    if (!parts[0]?.startsWith(".")) {
      const anchor = el.parentElement?.closest('[class*="sigil-"], [class*="recharts-"]');
      if (anchor) parts.unshift(own(anchor));
    }
    if (isDashboard) {
      const tile = units.findIndex((u) => u.contains(el));
      if (tile >= 0) parts.unshift(`tile ${tile + 1}`);
    }
    return parts.join(" ");
  }

  const styleCache = new Map<Element, CSSStyleDeclaration>();
  const styleOf = (el: Element): CSSStyleDeclaration => {
    let style = styleCache.get(el);
    if (!style) {
      style = getComputedStyle(el);
      styleCache.set(el, style);
    }
    return style;
  };
  const chain = (el: Element): Element[] => {
    const out: Element[] = [];
    for (let e: Element | null = el; e; e = e.parentElement) out.push(e);
    return out;
  };
  const opacityOf = (el: Element): number =>
    chain(el).reduce((o, e) => o * Number(styleOf(e).opacity), 1);

  function isHidden(el: Element): boolean {
    const style = styleOf(el);
    if (style.visibility !== "visible" || opacityOf(el) < 0.05) return true;
    // Recharts keeps an off-screen span to measure text with.
    if (el.closest("#recharts_measurement_span")) return true;
    // The usual visually-hidden pattern: present for assistive technology only.
    return chain(el).some((e) => {
      const s = styleOf(e);
      return s.position === "absolute" && e.clientWidth <= 1 && e.clientHeight <= 1 && s.overflow === "hidden";
    });
  }

  // ----- Collect every visible label ----------------------------------------

  const rectQuad = (r: { left: number; top: number; right: number; bottom: number }): Point[] => [
    { x: r.left, y: r.top },
    { x: r.right, y: r.top },
    { x: r.right, y: r.bottom },
    { x: r.left, y: r.bottom },
  ];
  /** An SVG box in user space, mapped to the screen with its rotation kept. */
  const svgQuad = (el: SVGGraphicsElement): Point[] => {
    // An SVGRect, whatever the DOM types say: it has no left/right/top/bottom.
    const { x, y, width, height } = el.getBBox();
    const m = el.getScreenCTM();
    if (!m || width === 0) return [];
    return rectQuad({ left: x, top: y, right: x + width, bottom: y + height }).map((p) =>
      new DOMPoint(p.x, p.y).matrixTransform(m),
    );
  };
  const bounds = (quad: Point[]) => {
    const xs = quad.map((p) => p.x);
    const ys = quad.map((p) => p.y);
    return {
      left: Math.min(...xs),
      right: Math.max(...xs),
      top: Math.min(...ys),
      bottom: Math.max(...ys),
    };
  };

  const labels: Label[] = [];
  for (const el of document.querySelectorAll<SVGTextElement>("svg text")) {
    const text = el.textContent?.trim() ?? "";
    if (!text || isHidden(el)) continue;
    const quad = svgQuad(el);
    if (quad.length > 0) labels.push({ el, text, isSvg: true, quads: [quad] });
  }
  for (const el of document.body.querySelectorAll<HTMLElement>("*")) {
    if (el.closest("svg, script, style, option")) continue;
    const nodes = [...el.childNodes].filter(
      (n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim(),
    );
    if (nodes.length === 0 || isHidden(el)) continue;
    const quads = nodes.flatMap((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0).map(rectQuad);
    });
    if (quads.length === 0) continue;
    labels.push({
      el,
      text: nodes.map((n) => n.textContent?.trim()).join(" "),
      isSvg: false,
      quads,
    });
  }

  // ----- Cut and shortened text ---------------------------------------------

  /**
   * Can the reader still get the whole label? `text` is what the DOM holds: the
   * full label when CSS shortened it, a stem and an ellipsis when script did. In
   * the second case only a string that continues the stem counts.
   */
  function fullTextReachable(label: Label): boolean {
    const scope = label.el.closest(".sigil-root") ?? document.body;
    const stem = label.text.replace(/\s*(…|\.\.\.)$/, "");
    const byScript = stem !== label.text;
    // One or two letters match almost any string, and tell a reader nothing.
    if (byScript && stem.length < MIN_STEM_CHARS) return false;
    const holdsIt = (s: string | null | undefined): boolean => {
      for (let at = s?.indexOf(stem) ?? -1; s && at >= 0; at = s.indexOf(stem, at + 1)) {
        const startsWord = at === 0 || !/[\p{L}\p{N}]/u.test(s[at - 1]!);
        if (startsWord && (!byScript || /^[^….]/.test(s.slice(at + stem.length).trimStart()))) return true;
      }
      return false;
    };
    const shownInFull = labels.some(
      (l) =>
        l !== label &&
        scope.contains(l.el) &&
        holdsIt(l.text) &&
        !(styleOf(l.el).textOverflow === "ellipsis" && l.el.scrollWidth > l.el.clientWidth),
    );
    return (
      shownInFull ||
      [...scope.querySelectorAll("[aria-label]:not(svg), [title], svg title")].some(
        (e) =>
          holdsIt(e.getAttribute("aria-label")) ||
          holdsIt(e.getAttribute("title")) ||
          (e.tagName === "title" && holdsIt(e.textContent)),
      )
    );
  }

  /**
   * The mark a label is written on: the smallest sibling shape under its start or
   * middle. An unfilled one, such as a gauge arc, goes around a label, not under it.
   */
  function markUnder(label: Label, box: ReturnType<typeof bounds>) {
    const y = (box.top + box.bottom) / 2;
    const starts = [box.left + 1, (box.left + box.right) / 2, box.right - 1];
    let best: DOMRect | undefined;
    for (const shape of label.el.parentElement?.children ?? []) {
      if (!/^(rect|path|circle|ellipse|polygon)$/.test(shape.tagName)) continue;
      if (styleOf(shape).fill === "none") continue;
      const r = shape.getBoundingClientRect();
      if (y < r.top || y > r.bottom || !starts.some((x) => x >= r.left && x <= r.right)) continue;
      if (!best || r.width * r.height < best.width * best.height) best = r;
    }
    return best;
  }

  /** The part of a quad inside a box; a tilted one is kept whole while its middle is inside. */
  const clipTo = (quad: Point[], r: { left: number; top: number; right: number; bottom: number }): Point[] => {
    const box = bounds(quad);
    const tilted = quad[0]!.y !== quad[1]!.y;
    const left = Math.max(box.left, r.left);
    const right = Math.min(box.right, r.right);
    const top = Math.max(box.top, r.top);
    const bottom = Math.min(box.bottom, r.bottom);
    if (tilted) {
      const cx = (box.left + box.right) / 2;
      const cy = (box.top + box.bottom) / 2;
      return cx > r.left && cx < r.right && cy > r.top && cy < r.bottom ? quad : [];
    }
    return right > left && bottom > top ? rectQuad({ left, top, right, bottom }) : [];
  };

  /** What is on screen of each label: a clipped or scrolled-away part cannot collide. */
  const onScreen = new Map<Label, Point[][]>();

  for (const label of labels) {
    const fontSize = Number.parseFloat(styleOf(label.el).fontSize);
    const slackY = fontSize * LEADING_SHARE + CUT_TOLERANCE;
    let ellipsis = /(…|\.\.\.)$/.test(label.text);
    let cut = "";
    const inView: Point[][] = [];

    for (const quad of label.quads) {
      const box = bounds(quad);
      let shown = quad;
      if (label.isSvg) {
        const mark = markUnder(label, box);
        if (mark && (box.left < mark.left - CUT_TOLERANCE || box.right > mark.right + CUT_TOLERANCE)) {
          cut = `is ${Math.round(box.right - box.left)} px wide on a ${Math.round(mark.width)} px mark`;
        } else if (mark && (box.top < mark.top - slackY || box.bottom > mark.bottom + slackY)) {
          cut = `runs off a ${Math.round(mark.height)} px high mark`;
        }
      }
      for (const el of chain(label.el)) {
        // The page itself: the host's iframe has no more width than this.
        const isPage = el === document.documentElement;
        const style = styleOf(el);
        const clips = (v: string) => v === "hidden" || v === "clip";
        const scrolls = (v: string) => v === "auto" || v === "scroll";
        if (!isPage && !clips(style.overflowX) && !clips(style.overflowY) && !scrolls(style.overflowX) && !scrolls(style.overflowY)) continue;
        if (el instanceof SVGElement && el.tagName !== "svg") continue;
        // Page overflow is judged against the viewport, not body's own box.
        if (el === document.body) continue;
        const r = isPage
          ? { left: 0, right: document.documentElement.clientWidth, top: Number.NEGATIVE_INFINITY, bottom: Number.POSITIVE_INFINITY }
          : el.getBoundingClientRect();
        const outX = box.left < r.left - CUT_TOLERANCE || box.right > r.right + CUT_TOLERANCE;
        const outY = box.top < r.top - slackY || box.bottom > r.bottom + slackY;
        if ((outX && scrolls(style.overflowX)) || (outY && scrolls(style.overflowY))) {
          shown = clipTo(quad, r);
          break;
        }
        if (outX && style.textOverflow === "ellipsis") {
          shown = clipTo(quad, r);
          // Room for the ellipsis alone, or not even that: nothing to read.
          if (Math.min(box.right, r.right) - Math.max(box.left, r.left) < MIN_STEM_EM * fontSize) {
            cut = "has no room at all";
          } else ellipsis = true;
          break;
        }
        if ((outX && (isPage || clips(style.overflowX))) || (outY && clips(style.overflowY))) {
          cut = `runs outside ${isPage ? "the page" : describe(el)}`;
          shown = clipTo(quad, r);
          break;
        }
      }
      if (shown.length > 0) inView.push(shown);
    }
    onScreen.set(label, inView);
    if (cut) report(label.isSvg ? "svg-cut-text" : "cut-text", label.el, `“${label.text}” ${cut}`);
    if (ellipsis && !fullTextReachable(label)) {
      report("shortened-text", label.el, `“${label.text}” has no full version nearby`);
    }
  }

  // ----- Overlapping labels -------------------------------------------------

  /** Trim the leading off a quad's two short ends, along its own axis. */
  const glyphs = (quad: Point[]): Point[] => {
    const [a, b, c, d] = quad as [Point, Point, Point, Point];
    const mix = (p: Point, q: Point, t: number) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
    return [mix(a, d, LEADING_SHARE), mix(b, c, LEADING_SHARE), mix(c, b, LEADING_SHARE), mix(d, a, LEADING_SHARE)];
  };
  /** Separating-axis test: how deep two convex quads run into each other. */
  const depth = (p: Point[], q: Point[]): number => {
    let least = Number.POSITIVE_INFINITY;
    for (const poly of [p, q]) {
      for (let i = 0; i < 2; i++) {
        const a = poly[i]!;
        const b = poly[i + 1]!;
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const axis = { x: -(b.y - a.y) / len, y: (b.x - a.x) / len };
        const span = (pts: Point[]) => {
          const d = pts.map((pt) => pt.x * axis.x + pt.y * axis.y);
          return [Math.min(...d), Math.max(...d)] as const;
        };
        const [p0, p1] = span(p);
        const [q0, q1] = span(q);
        least = Math.min(least, Math.min(p1, q1) - Math.max(p0, q0));
      }
    }
    return least;
  };

  const placed = labels
    .flatMap((label) =>
      (onScreen.get(label) ?? []).map((quad) => {
        const trimmed = glyphs(quad);
        return { label, quad: trimmed, box: bounds(trimmed) };
      }),
    )
    .sort((a, b) => a.box.top - b.box.top);
  const seenPairs = new Set<string>();
  const ids = new Map(labels.map((l, i) => [l, i]));
  placed.forEach((a, i) => {
    for (let j = i + 1; j < placed.length; j++) {
      const b = placed[j]!;
      if (b.box.top >= a.box.bottom) break;
      if (a.label === b.label || a.box.left >= b.box.right || b.box.left >= a.box.right) continue;
      if (depth(a.quad, b.quad) <= OVERLAP_TOLERANCE) continue;
      const pair = [ids.get(a.label)!, ids.get(b.label)!].sort((x, y) => x - y);
      if (seenPairs.has(pair.join())) continue;
      seenPairs.add(pair.join());
      const [first, second] = pair.map((n) => labels[n]!) as [Label, Label];
      findings.push({
        rule: "overlap",
        element: [...new Set([describe(first.el), describe(second.el)])].join(" × "),
        detail: `“${first.text}” and “${second.text}”`,
      });
    }
  });

  // ----- Height and tab stops -----------------------------------------------

  for (const unit of units) {
    const { width, height } = unit.getBoundingClientRect();
    const budget = width < NARROW_BELOW ? HEIGHT_BUDGET_NARROW : HEIGHT_BUDGET;
    if (height > budget) report("height", unit, `${Math.round(height)} px, budget ${budget}`);
    if (isDashboard) continue;
    const stops = [...unit.querySelectorAll<HTMLElement | SVGElement>("a[href], button, input, select, textarea, [tabindex]")].filter(
      (e) => e.tabIndex >= 0 && !e.matches(":disabled") && !e.closest("th") && e.checkVisibility() && !isHidden(e),
    );
    if (stops.length > MAX_TAB_STOPS) {
      report("tab-stops", unit, `${stops.length} tab stops, budget ${MAX_TAB_STOPS}`);
    }
  }

  // ----- Contrast of SVG text -----------------------------------------------
  // axe reads the CSS `color` property, but SVG text is painted with `fill`.

  // The browser does the conversion: computed colours come back as rgb(),
  // oklch() or color(), depending on how the token was written.
  const pixel = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true })!;
  const parsed = new Map<string, Rgba | null>();
  const parseColor = (value: string): Rgba | null => {
    let color = parsed.get(value);
    if (color === undefined) {
      // `none` and gradient references are not colours.
      if (CSS.supports("color", value)) {
        pixel.clearRect(0, 0, 1, 1);
        pixel.fillStyle = value;
        pixel.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = pixel.getImageData(0, 0, 1, 1).data;
        color = [r!, g!, b!, a! / 255];
      } else color = null;
      parsed.set(value, color);
    }
    return color;
  };
  const over = (top: Rgba, alpha: number, under: Rgba): Rgba => {
    const a = top[3] * alpha;
    return [0, 1, 2].map((i) => top[i]! * a + under[i]! * (1 - a)).concat(1) as unknown as Rgba;
  };
  const luminance = (c: Rgba): number => {
    const [r, g, b] = c.slice(0, 3).map((v) => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  /** Colours a paint can have: one, or every stop of a gradient. */
  const paints = (value: string): Rgba[] => {
    const id = value.match(/^url\("?#([^")]+)"?\)/)?.[1];
    const stops = id ? [...(document.getElementById(id)?.querySelectorAll("stop") ?? [])] : [];
    if (stops.length > 0) {
      return stops.flatMap((stop) => {
        const c = parseColor(styleOf(stop).stopColor);
        return c ? [[c[0], c[1], c[2], c[3] * Number(styleOf(stop).stopOpacity)] as Rgba] : [];
      });
    }
    const color = parseColor(value);
    return color ? [color] : [];
  };
  /**
   * What lies under a point: page and element backgrounds, then earlier shapes.
   * More than one answer when a gradient is involved.
   */
  const backdrops = (text: Element, at: Point): Rgba[] => {
    let colors: Rgba[] = [[255, 255, 255, 1]];
    const paint = (top: Rgba[], alpha: number) => {
      if (top.length === 0) return;
      const mixed = colors.flatMap((under) => top.map((t) => over(t, alpha, under)));
      colors = [...new Map(mixed.map((c) => [c.map(Math.round).join(), c])).values()];
    };
    for (const el of chain(text).reverse()) {
      if (el instanceof SVGElement && el.tagName !== "svg") continue;
      paint(paints(styleOf(el).backgroundColor), 1);
      const image = styleOf(el).backgroundImage;
      if (image.includes("gradient(")) {
        paint((image.match(/(?:rgba?|oklch|oklab|color)\([^()]*\)/g) ?? []).flatMap(paints), 1);
      }
    }
    const svg = chain(text).filter((e) => e.tagName === "svg").pop();
    for (const shape of svg?.querySelectorAll<SVGGeometryElement>("rect, path, circle, ellipse, polygon") ?? []) {
      if (!(shape.compareDocumentPosition(text) & Node.DOCUMENT_POSITION_FOLLOWING)) break;
      if (shape.closest("defs, clipPath, mask, pattern")) continue;
      const matrix = shape.getScreenCTM();
      if (!matrix || styleOf(shape).visibility !== "visible") continue;
      if (!shape.isPointInFill(new DOMPoint(at.x, at.y).matrixTransform(matrix.inverse()))) continue;
      paint(paints(styleOf(shape).fill), Number(styleOf(shape).fillOpacity) * opacityOf(shape));
    }
    // A halo: a stroke drawn under the fill, wide enough to surround the glyphs.
    const { paintOrder, stroke, strokeWidth } = styleOf(text);
    if (paintOrder.startsWith("stroke") && Number.parseFloat(strokeWidth) >= MIN_HALO_PX) paint(paints(stroke), 1);
    return colors;
  };
  /** The lowest contrast of a text element, or null when it is high enough. */
  const tooLow = (el: Element, ink: string, inkOpacity: number, at: Point): string | null => {
    const style = styleOf(el);
    const ratios = backdrops(el, at).flatMap((under) =>
      paints(ink).map((color) => {
        const shown = over(color, inkOpacity * opacityOf(el), under);
        const [hi, lo] = [luminance(shown), luminance(under)].sort((a, b) => b - a) as [number, number];
        return (hi + 0.05) / (lo + 0.05);
      }),
    );
    const size = Number.parseFloat(style.fontSize);
    const isLarge = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    const ratio = Math.min(...ratios);
    return ratio < (isLarge ? 3 : 4.5) ? `${ratio.toFixed(2)}:1` : null;
  };
  const middle = (quad: Point[]): Point => ({
    x: quad.reduce((sum, p) => sum + p.x, 0) / 4,
    y: quad.reduce((sum, p) => sum + p.y, 0) / 4,
  });

  for (const { el, text, isSvg, quads } of labels) {
    if (!isSvg) continue;
    // A <tspan> may have a fill of its own.
    const owners = [el, ...el.querySelectorAll("tspan")].filter((e) =>
      [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim()),
    );
    for (const owner of owners) {
      const { fill, fillOpacity, stroke, strokeOpacity, strokeWidth, paintOrder } = styleOf(owner);
      // A stroke painted over the fill covers most of a small glyph: judge that colour.
      const isOutlined = stroke !== "none" && Number.parseFloat(strokeWidth) >= 1 && !paintOrder.startsWith("stroke");
      const [ink, opacity] = isOutlined ? [stroke, strokeOpacity] : [fill, fillOpacity];
      const low = tooLow(owner, ink, Number(opacity), middle(quads[0]!));
      if (low) {
        report("svg-contrast", el, `“${text}” ${low}`);
        break;
      }
    }
  }

  // ----- axe ----------------------------------------------------------------

  if (!withAxe) return findings;
  const { axe } = globalThis as unknown as {
    axe: { run(context: Document, options: object): Promise<AxeResults> };
  };
  const { violations, incomplete } = await axe.run(document, {
    runOnly: AXE_TAGS,
    resultTypes: ["violations", "incomplete"],
  });
  // Where axe gives up (a gradient behind the text, a symbol, a partly covered
  // element), measure instead of letting the text pass unseen.
  for (const node of incomplete.find((r) => r.id === "color-contrast")?.nodes ?? []) {
    const el = document.querySelector(String(node.target[0]));
    const label = labels.find((l) => l.el === el);
    if (!label || label.isSvg) continue;
    const low = tooLow(label.el, styleOf(label.el).color, 1, middle(label.quads[0]!));
    if (low) report("contrast", label.el, `“${label.text}” ${low}`);
  }
  for (const { id, help, nodes } of violations) {
    for (const node of nodes) {
      const el = document.querySelector(String(node.target[0])) ?? document.documentElement;
      const text = el.textContent?.trim() ?? "";
      if (id === "color-contrast") {
        // Covered above: inside an SVG axe judges a colour that is not painted.
        if (!el.closest("svg")) report("contrast", el, `“${text}” ${node.any[0]?.data?.contrastRatio}:1`);
      } else if (id === "label-content-name-mismatch" && (el.closest("svg") || text.includes("…"))) {
        // Not a mismatch: axe joins an SVG mark's <text> elements without a space
        // ("Used78" against "Used: 78"), and a shortened label is meant to have
        // its full form in the name.
      } else {
        report(`axe/${id}`, el, `${help}: “${text.slice(0, 60)}”`);
      }
    }
  }

  return findings;
}
