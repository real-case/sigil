// Keeps the findings register (specs/ui-ux-audit.md) in step with the widget
// registry and with what the UI check knows about. A widget without a section,
// a baseline entry nobody has written down, or a finding that says "open" after
// its defect is gone would each make the register quietly wrong.

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { WIDGETS } from "../registry.js";
import type { BaselineEntry } from "../../scripts/ui-check/baseline.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const register = readFileSync(join(ROOT, "specs", "ui-ux-audit.md"), "utf8");
const baseline = JSON.parse(
  readFileSync(join(ROOT, "scripts", "ui-check", "baseline.json"), "utf8"),
) as BaselineEntry[];

/**
 * Widgets that may be registered before they have a section. They arrive with
 * pull requests #77 to #80; task P2.T1 of the audit plan empties this list.
 */
const PENDING = ["funnel", "info-card", "distribution", "timeline"];

interface Finding {
  id: string;
  section: string;
  severity: string;
  evidence: string;
  checks: string[];
  status: string;
  note: string;
}

/** The body under a heading, up to the next heading of the same level or higher. */
function sectionOf(heading: string): string {
  const level = heading.match(/^#+/)![0].length;
  const lines = register.split("\n");
  const start = lines.indexOf(heading);
  if (start < 0) return "";
  const end = lines.findIndex((l, i) => i > start && new RegExp(`^#{1,${level}} `).test(l));
  return lines.slice(start + 1, end < 0 ? undefined : end).join("\n");
}

/** Rows of the first table, keyed by column title. */
function rowsOf(section: string): Record<string, string>[] {
  const cells = (line: string) => line.split("|").slice(1, -1).map((c) => c.trim());
  const lines = section.split("\n").filter((l) => l.startsWith("|"));
  const head = cells(lines[0] ?? "");
  return lines.slice(2).map((l) => Object.fromEntries(cells(l).map((c, i) => [head[i] ?? "", c])));
}

const toFinding = (section: string, row: Record<string, string>): Finding => ({
  id: row["Id"] ?? "",
  section,
  severity: row["Severity"] ?? "",
  evidence: row["Evidence"] ?? "",
  checks: [...(row["Checks"] ?? "").matchAll(/`([^`]+)`/g)].map((m) => m[1]!),
  status: row["Status"] ?? "",
  note: row["Pull request or reason"] ?? "",
});

const sections = [...sectionOf("## Widgets").matchAll(/^### (.+)$/gm)].map((m) => m[1]!);
const widgetFindings = sections.flatMap((name) =>
  rowsOf(sectionOf(`### ${name}`)).map((row) => toFinding(name, row)),
);
const findings = [
  ...widgetFindings,
  ...rowsOf(sectionOf("## Shared states")).map((row) => toFinding("shared states", row)),
];

/** A baseline entry as the register writes it: no tile numbers. */
const checkOf = (e: BaselineEntry) => `${e.rule} ${e.element.replace(/tile \d+/g, "tile")}`;
const seen = new Set(baseline.map((e) => `${e.widget}: ${checkOf(e)}`));

describe("UI/UX findings register", () => {
  it("has a section for every registered widget and for nothing else", () => {
    const registered = WIDGETS.map((w) => w.name);
    expect(registered.filter((w) => !sections.includes(w) && !PENDING.includes(w))).toEqual([]);
    expect(sections.filter((s) => !registered.includes(s as never))).toEqual([]);
  });

  it("lists every such widget in the manual protocol", () => {
    expect(rowsOf(sectionOf("## Manual protocol")).map((r) => r["Widget"])).toEqual(sections);
  });

  it("covers the shared states", () => {
    expect(rowsOf(sectionOf("## Shared states")).length).toBeGreaterThan(0);
  });

  it("gives every finding a unique id, a severity, evidence and a status", () => {
    expect(new Set(findings.map((f) => f.id)).size).toBe(findings.length);
    for (const f of findings) {
      expect(f.id, "id").toMatch(/^[A-Z]+-\d+$/);
      expect(["critical", "major", "minor"], f.id).toContain(f.severity);
      expect(["open", "fixed", "declined"], f.id).toContain(f.status);
      expect(f.evidence, f.id).not.toBe("");
      // "fixed" without a pull request, or "declined" without a reason, cannot be checked later.
      if (f.status !== "open") expect(f.note, f.id).not.toBe("");
    }
  });

  it("has a finding that is not fixed for every baseline entry", () => {
    const written = new Set(
      widgetFindings
        .filter((f) => f.status !== "fixed")
        .flatMap((f) => f.checks.map((c) => `${f.section}: ${c}`)),
    );
    const missing = [...seen].filter((s) => !written.has(s) && !PENDING.includes(s.split(":")[0]!));
    expect(missing).toEqual([]);
  });

  it("keeps no finding open whose defect the check no longer sees", () => {
    const gone = widgetFindings
      .filter((f) => f.status === "open")
      .flatMap((f) => f.checks.map((c) => `${f.section}: ${c}`))
      .filter((c) => !seen.has(c));
    expect(gone).toEqual([]);
  });
});
