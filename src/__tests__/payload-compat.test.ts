// Every payload that worked must keep working: models and saved chats hold old
// ones. The fixtures are the sandbox presets as they were on 2026-12-24, with
// what the tool returned for each. They are frozen on purpose. When this test
// fails, change the schema or the tool, not the fixture; a new preset does not
// need an entry.
//
// Each fixture file maps a preset id to `{ input, output }`; `output` is left
// out when the tool returned its input unchanged.

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer } from "../mcp-server.js";
import { WIDGETS } from "../registry.js";
import { isBarChartPayload } from "../widgets/bar-chart/guard.js";
import { isDashboardPayload } from "../widgets/dashboard/guard.js";
import { isDistributionPayload } from "../widgets/distribution/guard.js";
import { isFunnelPayload } from "../widgets/funnel/guard.js";
import { isHeatmapPayload } from "../widgets/heatmap/guard.js";
import { isInfoCardPayload } from "../widgets/info-card/guard.js";
import { isLineChartPayload } from "../widgets/line-chart/guard.js";
import { isMapPayload } from "../widgets/map/guard.js";
import { isPieChartPayload } from "../widgets/pie-chart/guard.js";
import { isSankeyPayload } from "../widgets/sankey/guard.js";
import { isScatterChartPayload } from "../widgets/scatter-chart/guard.js";
import { isStatPanelPayload } from "../widgets/stat-panel/guard.js";
import { isTablePayload } from "../widgets/table/guard.js";
import { isTimelinePayload } from "../widgets/timeline/guard.js";
import { isTreemapPayload } from "../widgets/treemap/guard.js";

const GUARDS: Record<string, (value: unknown) => boolean> = {
  "bar-chart": isBarChartPayload,
  "line-chart": isLineChartPayload,
  "pie-chart": isPieChartPayload,
  table: isTablePayload,
  "scatter-chart": isScatterChartPayload,
  treemap: isTreemapPayload,
  heatmap: isHeatmapPayload,
  "stat-panel": isStatPanelPayload,
  sankey: isSankeyPayload,
  dashboard: isDashboardPayload,
  map: isMapPayload,
  funnel: isFunnelPayload,
  "info-card": isInfoCardPayload,
  distribution: isDistributionPayload,
  timeline: isTimelinePayload,
};

type Payload = Record<string, unknown>;
type Fixture = Record<string, { input: Payload; output?: Payload }>;

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "payloads");

let client: Client;

beforeAll(async () => {
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  client = new Client({ name: "payload-compat", version: "0.0.0" });
  await createServer().connect(serverTransport);
  await client.connect(clientTransport);
});

afterAll(() => client.close());

it("covers every registered widget", () => {
  expect(Object.keys(GUARDS).sort()).toEqual(WIDGETS.map((w) => w.name).sort());
});

describe.each(Object.entries(GUARDS))("%s payloads keep working", (widget, guard) => {
  const fixture = JSON.parse(readFileSync(join(FIXTURES, `${widget}.json`), "utf8")) as Fixture;

  it.each(Object.entries(fixture))("%s", async (_, { input, output = input }) => {
    const result = await client.callTool({
      name: `render_${widget.replace(/-/g, "_")}`,
      arguments: input,
    });
    expect(result.isError ?? false, JSON.stringify(result.content)).toBe(false);
    expect(result.structuredContent).toEqual(output);
    expect(guard(input), "guard on the input").toBe(true);
    expect(guard(output), "guard on the output").toBe(true);
  });
});
