/**
 * A development-only MCP server with one tool, `probe_host_growth`. The steps
 * for running it in each host are in `specs/ui-ux-audit.md`, "Host growth".
 *
 *   tsx scripts/host-probe/server.ts          stdio, for Claude Desktop and VS Code
 *   tsx scripts/host-probe/server.ts --http   http://127.0.0.1:3002/mcp, for Claude web behind a tunnel
 */
import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { build, type Rollup } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const PORT = 3002;
const PROBE_URI = "ui://sigil-host-probe/probe";

async function bundleProbe(): Promise<string> {
  const { output } = (await build({
    configFile: false,
    root: import.meta.dirname,
    // stdout belongs to the MCP transport.
    logLevel: "silent",
    plugins: [viteSingleFile()],
    build: { write: false },
  })) as Rollup.RollupOutput;
  const page = output.find((file) => file.fileName === "index.html");
  if (page?.type !== "asset") throw new Error("The probe did not build to an index.html");
  return page.source.toString();
}

function createProbeServer(html: string): McpServer {
  const server = new McpServer({ name: "sigil-host-probe", version: "0.0.0" });
  registerAppResource(server, "probe", PROBE_URI, { mimeType: RESOURCE_MIME_TYPE }, async () => ({
    contents: [{ uri: PROBE_URI, mimeType: RESOURCE_MIME_TYPE, text: html }],
  }));
  registerAppTool(
    server,
    "probe_host_growth",
    {
      title: "Host growth probe",
      description: "Show the Sigil host growth probe. Use only when the user asks for the host growth probe.",
      inputSchema: {},
      _meta: { ui: { resourceUri: PROBE_URI } },
    },
    async () => ({ content: [{ type: "text", text: "The probe is shown." }] }),
  );
  return server;
}

const html = await bundleProbe();
if (process.argv.includes("--http")) {
  const app = createMcpExpressApp({ host: "127.0.0.1" });
  // Stateless: each request gets a server of its own, so there is no session to lose.
  app.post("/mcp", async (req, res) => {
    const server = createProbeServer(html);
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on("close", () => void server.close());
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  });
  app.listen(PORT, "127.0.0.1", () => {
    console.log(`Host growth probe on http://127.0.0.1:${PORT}/mcp`);
  });
} else {
  await createProbeServer(html).connect(new StdioServerTransport());
}
