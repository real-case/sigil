/**
 * `npm run test:ui` — renders sandbox presets in Chromium, one per page load,
 * and reports what a unit test cannot see: cut or overlapping text, height,
 * tab stops, contrast and axe violations.
 *
 *   npm run test:ui                 the six densest presets, all widths and themes
 *   npm run test:ui -- --fixtures   prove every detector on a seeded defect
 *
 * Needs Chromium once: `npx playwright install chromium`.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { cpus } from "node:os";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import { build } from "vite";
import { WIDGET_ENTRIES } from "../../src/widgets/sandbox/datasets/index.js";
import { detect, type Finding } from "./detectors.js";
import { FIXTURES, fixturePage } from "./fixtures.js";

const ROOT = resolve(import.meta.dirname, "../..");
const OUT_DIR = resolve(ROOT, ".cache/ui-check");
const WIDTHS = [320, 480, 768] as const;
const THEMES = ["light", "dark"] as const;
const READY_TIMEOUT_MS = 10_000;
const DENSE_PRESETS = [
  "bar-large-vertical",
  "table-large",
  "heatmap-large",
  "sankey-large",
  "map-large",
  "dashboard-overview",
];
/** The whole matrix has to fit NFR-3's five minutes; the plan's figure is 118 presets. */
const PLANNED_STATES = 118 * WIDTHS.length * THEMES.length;

interface State {
  widget: string;
  preset: string;
  width: (typeof WIDTHS)[number];
  theme: (typeof THEMES)[number];
}
interface StateResult {
  state: State;
  findings: Finding[];
  /** The state never rendered properly, so its findings mean nothing. */
  failure?: string;
}

const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

async function newContext(browser: Browser): Promise<BrowserContext> {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  // esbuild wraps named functions in `__name`, which a serialised one still calls.
  await context.addInitScript("globalThis.__name = (fn) => fn;");
  return context;
}

async function inspect(page: Page, isDashboard: boolean): Promise<Finding[]> {
  await page.evaluate(axeSource);
  return page.evaluate(detect, { isDashboard });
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
      return (await inspect(page, false)).map((f) => f.rule);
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

async function checkState(page: Page, url: string, state: State): Promise<StateResult> {
  const { widget, preset, width, theme } = state;
  const errors: string[] = [];
  const onError = (error: Error) => errors.push(error.message);
  page.on("pageerror", onError);
  try {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`${url}?${new URLSearchParams({ widget, dataset: preset, theme })}`);
    const ready = await page
      .waitForFunction(() => document.documentElement.dataset["ready"], null, { timeout: READY_TIMEOUT_MS })
      .then((handle) => handle.jsonValue())
      .catch(() => undefined);
    if (errors.length > 0) return { state, findings: [], failure: errors.join("; ") };
    if (ready !== "true") return { state, findings: [], failure: ready ? "preset not found" : "not ready" };
    return { state, findings: await inspect(page, widget === "dashboard") };
  } finally {
    page.off("pageerror", onError);
  }
}

async function checkPresets(browser: Browser, url: string, presets: string[]): Promise<boolean> {
  const queue: State[] = WIDGET_ENTRIES.flatMap((entry) =>
    entry.datasets
      .filter((d) => presets.includes(d.id))
      .flatMap((d) =>
        WIDTHS.flatMap((width) =>
          THEMES.map((theme) => ({ widget: entry.key, preset: d.id, width, theme })),
        ),
      ),
  );
  const total = queue.length;
  if (total !== presets.length * WIDTHS.length * THEMES.length) {
    throw new Error(`Expected every one of ${presets.join(", ")} in WIDGET_ENTRIES`);
  }

  const started = performance.now();
  const results: StateResult[] = [];
  const workers = Math.min(4, Math.max(1, cpus().length));
  await Promise.all(
    Array.from({ length: workers }, async () => {
      const context = await newContext(browser);
      const page = await context.newPage();
      for (let state = queue.shift(); state; state = queue.shift()) {
        results.push(await checkState(page, url, state));
      }
      await context.close();
    }),
  );
  const perState = (performance.now() - started) / total;

  const name = (s: State) => `${s.widget} ${s.preset} ${s.width} ${s.theme}`;
  results.sort((a, b) => name(a.state).localeCompare(name(b.state)));
  for (const { state, findings, failure } of results) {
    console.log(`\n${name(state)}${failure ? ` — FAILED: ${failure}` : ""}`);
    const groups = new Map<string, Finding[]>();
    for (const f of findings) {
      const key = `${f.rule}  ${f.element}`;
      groups.set(key, [...(groups.get(key) ?? []), f]);
    }
    for (const [key, group] of groups) {
      console.log(`  ${key} ×${group.length}  e.g. ${group[0]!.detail}`);
    }
  }
  const failed = results.filter((r) => r.failure).length;
  console.log(
    `\n${total} states, ${results.reduce((n, r) => n + r.findings.length, 0)} findings, ${failed} failed; ` +
      `${Math.round(perState)} ms per state with ${workers} pages, ` +
      `so ${PLANNED_STATES} states project to ${Math.round((perState * PLANNED_STATES) / 1000)} s`,
  );
  return failed === 0;
}

const { values } = parseArgs({ options: { fixtures: { type: "boolean", default: false } } });
const url = values.fixtures ? "" : await buildSandbox();
const browser = await chromium.launch();
try {
  const ok = values.fixtures
    ? await checkFixtures(browser)
    : await checkPresets(browser, url, DENSE_PRESETS);
  if (!ok) process.exitCode = 1;
} finally {
  await browser.close();
}
