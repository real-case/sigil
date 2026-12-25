/**
 * `npm run test:ui` — renders every sandbox preset in Chromium, one per page
 * load, and reports what a unit test cannot see: cut or overlapping text,
 * height, tab stops, contrast and axe violations. Known defects are listed in
 * `baseline.json`; anything else fails the run. `interactions.ts` adds what only
 * shows when a widget is used.
 *
 *   npm run test:ui                         every preset, width and theme
 *   npm run test:ui -- --widget bar-chart   one widget
 *   npm run test:ui -- --update-baseline    rewrite the baseline from this run
 *   npm run test:ui -- --fixtures           prove every detector on a seeded defect
 *
 * Needs Chromium once: `npx playwright install chromium`.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { cpus } from "node:os";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import { build } from "vite";
import { WIDGETS } from "../../src/registry.js";
import { WIDGET_ENTRIES } from "../../src/widgets/sandbox/datasets/index.js";
import { compare, serialize, toEntries, type BaselineEntry, type State } from "./baseline.js";
import { detect, type Finding } from "./detectors.js";
import { FIXTURES, fixturePage } from "./fixtures.js";
import { INTERACTIONS } from "./interactions.js";

const ROOT = resolve(import.meta.dirname, "../..");
const BASELINE_FILE = resolve(import.meta.dirname, "baseline.json");
const OUT_DIR = resolve(ROOT, ".cache/ui-check");
const WIDTHS = [320, 480, 768] as const;
const THEMES = ["light", "dark"] as const;
/**
 * axe takes about a third of a run and its rules depend little on width. It runs
 * at the narrowest one, where wide content is most likely to need scrolling.
 */
const AXE_WIDTH = WIDTHS[0];
const READY_TIMEOUT_MS = 10_000;
const IDLE_SETTLE_MS = 200;
const IDLE_SAMPLE_MS = 300;
/** A loop does one a frame, about 18 in the sample. */
const IDLE_MAX_LAYOUTS = 6;
/** With a host that takes questions, marks join the tab order: counted at one width, in one theme. */
const HOST_STATE = { width: 480, theme: "light", host: "accept" } as const;

interface StateResult {
  state: State;
  findings: Finding[];
  /** The state never rendered properly, so its findings mean nothing. */
  failure?: string;
}

/** A page keeps memory across navigations: 2 GB by the end of a full run. A fresh one gives it back. */
const STATES_PER_PAGE = 30;

/**
 * Error cards each preset shows on purpose. A widget that crashes inside a
 * dashboard tile is caught by its boundary and raises no page error, so any
 * other error card fails the state.
 */
const EXPECTED_ERRORS: Record<string, number> = { "dashboard-degraded": 3 };

/** How many widgets a preset draws: a dashboard and each of its tiles, otherwise one. */
function expectedWidgets({ widget, preset }: State): number {
  const payload = WIDGET_ENTRIES.find((e) => e.key === widget)?.datasets.find((d) => d.id === preset)
    ?.payload as { tiles?: { tiles?: unknown[] }[] } | undefined;
  if (widget !== "dashboard") return 1;
  // An entry is a tile, or a section that holds tiles of its own.
  const tiles = (payload?.tiles ?? []).reduce((n, entry) => n + (entry.tiles?.length ?? 1), 0);
  return 1 + tiles - (EXPECTED_ERRORS[preset] ?? 0);
}

const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

async function newContext(browser: Browser, locale = "en-US", timezoneId = "UTC"): Promise<BrowserContext> {
  const context = await browser.newContext({
    reducedMotion: "reduce",
    locale,
    timezoneId,
  });
  // esbuild wraps named functions in `__name`, which a serialised one still calls.
  await context.addInitScript("globalThis.__name = (fn) => fn;");
  return context;
}

async function inspect(page: Page, isDashboard: boolean, withAxe: boolean): Promise<Finding[]> {
  if (withAxe) await page.evaluate(axeSource);
  return page.evaluate(detect, { isDashboard, withAxe });
}

async function checkFixtures(browser: Browser): Promise<boolean> {
  const context = await newContext(browser);
  const page = await context.newPage();
  await page.setViewportSize({ width: 768, height: 800 });
  let ok = true;
  for (const { name, rule, seeded, clean } of FIXTURES) {
    const rulesOn = async (body: string) => {
      await page.goto("about:blank");
      await page.setContent(fixturePage(body));
      return (await inspect(page, false, true)).map((f) => f.rule);
    };
    const onSeeded = await rulesOn(seeded);
    const onClean = await rulesOn(clean);
    const passed = onSeeded.length > 0 && onSeeded.every((r) => r === rule) && onClean.length === 0;
    ok &&= passed;
    console.log(`${passed ? "ok  " : "FAIL"} ${rule.padEnd(16)} ${name}`);
    if (!passed) {
      console.log(`       seeded reported [${onSeeded.join(", ")}], clean reported [${onClean.join(", ")}]`);
    }
  }
  const url = await buildSandbox();
  const stops = async (host: State["host"]) => {
    const result = await checkState(page, url, { widget: "host-fixture", preset: "", ...HOST_STATE, host });
    if (result.failure !== undefined) throw new Error(`Host fixture: ${result.failure}`);
    return result.findings.filter((f) => f.rule === "tab-stops").length;
  };
  const without = await stops("none");
  const withHost = await stops("accept");
  const passed = without === 0 && withHost === 1;
  ok &&= passed;
  console.log(`${passed ? "ok  " : "FAIL"} ${"tab-stops".padEnd(16)} Tab stop that exists only with a host`);
  if (!passed) console.log(`       reported ${without} times without a host and ${withHost} times with one`);

  const idleOn = async (script: string) => {
    await page.goto("about:blank");
    await page.setContent(fixturePage(`<p id="still">Still</p><script>${script}</script>`));
    return isIdle(page);
  };
  const loop = "const el = document.getElementById('still'); new ResizeObserver(() => { el.style.width = el.offsetWidth + (Date.now() % 2 ? 1 : -1) + 'px'; }).observe(el);";
  const idlePassed = !(await idleOn(loop)) && (await idleOn(""));
  ok &&= idlePassed;
  console.log(`${idlePassed ? "ok  " : "FAIL"} ${"idle".padEnd(16)} Layout that feeds itself`);

  await context.close();
  return ok;
}

async function buildSandbox(): Promise<string> {
  process.env["WIDGET"] = "sandbox";
  await build({
    configFile: resolve(ROOT, "vite.config.ts"),
    logLevel: "error",
    // Outside dist/, which is what npm publishes.
    build: { outDir: OUT_DIR, emptyOutDir: true },
  });
  return pathToFileURL(resolve(OUT_DIR, "index.html")).href;
}

/** Opens one preset and says why it did not render properly, or null when it did. */
async function openState(page: Page, url: string, state: State): Promise<string | null> {
  const { widget, preset, width, theme, host } = state;
  const errors: string[] = [];
  const onError = (error: Error) => errors.push(error.message);
  page.on("pageerror", onError);
  try {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`${url}?${new URLSearchParams({ widget, dataset: preset, theme, host })}`);
    const ready = await page
      .waitForFunction(() => document.documentElement.dataset["ready"], null, { timeout: READY_TIMEOUT_MS })
      .then((handle) => handle.jsonValue())
      .catch(() => undefined);
    if (errors.length > 0) return errors.join("; ");
    if (ready !== "true") return ready ? "preset not found" : "not ready";
    // A widget that renders nothing has no findings either.
    const shown = await page.evaluate(() => ({
      widgets: document.querySelectorAll(".sigil-root").length,
      errors: [...document.querySelectorAll('[role="alert"]')].map((e) => e.textContent),
    }));
    if (shown.errors.length !== (EXPECTED_ERRORS[preset] ?? 0)) {
      return `${shown.errors.length} error cards: ${shown.errors.join("; ")}`;
    }
    if (shown.widgets !== expectedWidgets(state)) {
      return `${shown.widgets} widgets drawn, expected ${expectedWidgets(state)}`;
    }
    return null;
  } finally {
    page.off("pageerror", onError);
  }
}

async function checkState(page: Page, url: string, state: State): Promise<StateResult> {
  const failure = await openState(page, url, state);
  if (failure !== null) return { state, findings: [], failure };
  const { widget, width, host } = state;
  const findings = await inspect(page, widget === "dashboard", host === "none" && width === AXE_WIDTH);
  // The layout with a host is the one already checked without it.
  return { state, findings: host === "none" ? findings : findings.filter((f) => f.rule === "tab-stops") };
}

/** Whether a page has stopped working: a re-render loop never does, though it looks still. */
async function isIdle(page: Page): Promise<boolean> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  const layouts = async () => {
    const { metrics } = await cdp.send("Performance.getMetrics");
    return metrics.find((m) => m.name === "RecalcStyleCount")?.value ?? 0;
  };
  const before = await layouts();
  await page.waitForTimeout(IDLE_SAMPLE_MS);
  const after = await layouts();
  await cdp.detach();
  return after - before < IDLE_MAX_LAYOUTS;
}

/**
 * Each widget comes to rest in a box with a fraction of a pixel, which a tile
 * of a dashboard often is and a whole viewport never.
 */
async function checkIdle(browser: Browser, url: string, presets: readonly State[]): Promise<boolean> {
  const context = await newContext(browser);
  const page = await context.newPage();
  let ok = true;
  for (const state of presets) {
    const problem = await openState(page, url, state);
    await page.addStyleTag({ content: "#root { width: calc(100% - 0.4px); }" });
    await page.waitForTimeout(IDLE_SETTLE_MS);
    if (problem === null && (await isIdle(page))) continue;
    ok = false;
    console.log(`FAILED  ${nameOf(state)}: ${problem ?? "keeps rendering and never comes to rest"}`);
  }
  if (ok) console.log(`ok      ${presets.map((s) => s.widget).join(", ")}: at rest once drawn`);
  await context.close();
  return ok;
}

async function checkInteractions(browser: Browser, url: string, widget: string | undefined): Promise<boolean> {
  const context = await newContext(browser);
  const page = await context.newPage();
  let ok = true;
  for (const { name, state, run } of INTERACTIONS) {
    if (widget !== undefined && state.widget !== widget) continue;
    const problem = (await openState(page, url, state)) ?? (await run(page));
    ok &&= problem === null;
    console.log(problem === null ? `ok      ${name}` : `FAILED  ${name}: ${problem}`);
  }
  await context.close();
  return ok;
}

/**
 * One number must read the same whatever the browser speaks: every preset is
 * drawn for a German reader in Tokyo and compared with the usual picture.
 */
async function checkLocale(browser: Browser, url: string, presets: readonly State[]): Promise<boolean> {
  const usual = await newContext(browser);
  const other = await newContext(browser, "de-DE", "Asia/Tokyo");
  const pages = [await usual.newPage(), await other.newPage()] as const;
  const textOf = async (page: Page, state: State) => {
    const failure = await openState(page, url, state);
    if (failure !== null) return [failure];
    return page.evaluate(() =>
      [...document.querySelectorAll("#root *")].flatMap((el) => [
        el.childElementCount === 0 && el.tagName !== "STYLE" ? (el.textContent ?? "") : "",
        el.getAttribute("aria-label") ?? "",
      ]),
    );
  };
  let ok = true;
  for (const state of presets) {
    const [expected, seen] = await Promise.all(pages.map((page) => textOf(page, state))) as [string[], string[]];
    const at = expected.findIndex((text, i) => text !== seen[i]);
    if (at < 0 && expected.length === seen.length) continue;
    ok = false;
    console.log(`FAILED  ${nameOf(state)}: “${expected[at]}” reads “${seen[at]}” in de-DE`);
  }
  if (ok) console.log(`ok      ${presets.length} presets read the same in de-DE`);
  await Promise.all([usual.close(), other.close()]);
  return ok;
}

async function runStates(browser: Browser, url: string, states: readonly State[]): Promise<StateResult[]> {
  const queue = [...states];
  const results: StateResult[] = [];
  await Promise.all(
    Array.from({ length: Math.min(4, cpus().length) }, async () => {
      while (queue.length > 0) {
        const context = await newContext(browser);
        const page = await context.newPage();
        for (const state of queue.splice(0, STATES_PER_PAGE)) {
          results.push(await checkState(page, url, state));
        }
        await context.close();
      }
    }),
  );
  return results;
}

const nameOf = (s: State) => `${s.widget} ${s.preset} ${s.width} ${s.theme}${s.host === "none" ? "" : ` host=${s.host}`}`;

async function checkPresets(
  browser: Browser,
  widget: string | undefined,
  updateBaseline: boolean,
): Promise<boolean> {
  const unchecked = WIDGETS.filter((w) => !WIDGET_ENTRIES.some((e) => e.key === w.name && e.datasets.length > 0));
  if (unchecked.length > 0) {
    throw new Error(`No sandbox preset for ${unchecked.map((w) => w.name).join(", ")}: add it to WIDGET_ENTRIES`);
  }
  const entries = WIDGET_ENTRIES.filter((e) => widget === undefined || e.key === widget);
  if (entries.length === 0) {
    throw new Error(`Unknown widget "${widget}". Expected one of: ${WIDGET_ENTRIES.map((e) => e.key).join(", ")}`);
  }
  const states = entries.flatMap((entry) =>
    entry.datasets.flatMap((d): State[] => [
      ...WIDTHS.flatMap((width) =>
        THEMES.map((theme) => ({ widget: entry.key, preset: d.id, width, theme, host: "none" as const })),
      ),
      { widget: entry.key, preset: d.id, ...HOST_STATE },
    ]),
  );

  const url = await buildSandbox();
  const started = performance.now();
  const usual = states.filter((s) => s.width === 480 && s.theme === "light" && s.host === "none");
  const [results, interactionsPass, localePasses, idlePasses] = await Promise.all([
    runStates(browser, url, states),
    checkInteractions(browser, url, widget),
    checkLocale(browser, url, usual),
    checkIdle(browser, url, usual.filter((s, i) => s.widget !== usual[i - 1]?.widget)),
  ]);
  const seconds = Math.round((performance.now() - started) / 1000);

  const failures = results.filter((r) => r.failure !== undefined);
  for (const { state, failure } of failures) console.log(`FAILED  ${nameOf(state)}: ${failure}`);

  const known = JSON.parse(readFileSync(BASELINE_FILE, "utf8")) as BaselineEntry[];
  const inRun = (e: BaselineEntry) => widget === undefined || e.widget === widget;
  const current = results.flatMap((r) => toEntries(r.state, r.findings));
  console.log(`${results.length} states in ${seconds} s, ${current.length} findings, ${failures.length} failed`);
  // A state that never rendered has no findings, which is not the same as clean.
  if (failures.length > 0 || !interactionsPass || !localePasses || !idlePasses) return false;

  if (updateBaseline) {
    writeFileSync(BASELINE_FILE, serialize([...known.filter((e) => !inRun(e)), ...current]));
    console.log("Baseline rewritten.");
    return true;
  }

  const { added, stale, fewer } = compare(known.filter(inRun), current);
  const print = (title: string, list: readonly BaselineEntry[]) => {
    if (list.length > 0) console.log(`\n${title}`);
    for (const e of list) {
      const seen = results
        .find((r) => nameOf(r.state) === nameOf(e))
        ?.findings.find((f) => f.rule === e.rule && f.element === e.element);
      console.log(`  ${nameOf(e)}  ${e.rule}  ${e.element} ×${e.count}${seen ? `  e.g. ${seen.detail}` : ""}`);
    }
  };
  print("New findings, or known ones that occur more often:", added);
  print("Fixed, but still in the baseline (run with --update-baseline):", stale);
  print("Known findings that occur less often (not a failure):", fewer);
  return added.length === 0 && stale.length === 0;
}

const { values } = parseArgs({
  options: {
    fixtures: { type: "boolean", default: false },
    widget: { type: "string" },
    "update-baseline": { type: "boolean", default: false },
  },
});
// Hinting rounds glyph widths by the machine's font settings, which moves text a
// pixel or two between a laptop and CI: enough to change what overlaps.
const browser = await chromium.launch({
  args: ["--font-render-hinting=none", "--enable-font-subpixel-positioning"],
});
try {
  const ok = values.fixtures
    ? await checkFixtures(browser)
    : await checkPresets(browser, values.widget, values["update-baseline"]);
  if (!ok) process.exitCode = 1;
} finally {
  await browser.close();
}
