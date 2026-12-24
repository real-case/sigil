import { App } from "@modelcontextprotocol/ext-apps";

// Answers one question about a host: does its frame follow the widget when the
// widget grows after it has loaded? A frame that stops short makes the content
// scroll inside the chat, which decides how "Show all" may behave in Sigil.

/** Long enough for a host that animates the resize. */
const SETTLE_MS = 1500;

const probe = document.getElementById("probe")!;
const readout = document.getElementById("readout")!;
const app = new App({ name: "sigil-host-probe", version: "0.0.0" }, {});

let timer: ReturnType<typeof setTimeout> | undefined;
let settled = false;

function show(): void {
  const wanted = probe.offsetHeight;
  const frame = window.innerHeight;
  const { containerDimensions, displayMode, platform } = app.getHostContext() ?? {};
  const host = app.getHostVersion();
  const verdict = !settled ? "measuring…" : frame >= wanted ? "yes" : `no, stops at ${frame} px`;
  readout.textContent = [
    `host: ${host ? `${host.name} ${host.version}` : "unknown"}${platform ? ` (${platform})` : ""}`,
    `displayMode: ${displayMode ?? "not given"}`,
    `containerDimensions: ${JSON.stringify(containerDimensions) ?? "not given"}`,
    `content: ${wanted} px, frame: ${frame} px`,
    `frame follows the content: ${verdict}`,
  ].join("\n");
}

function measure(): void {
  settled = false;
  show();
  clearTimeout(timer);
  timer = setTimeout(() => {
    settled = true;
    show();
  }, SETTLE_MS);
}

for (const button of document.querySelectorAll<HTMLButtonElement>("button")) {
  button.addEventListener("click", () => {
    probe.style.height = `${button.dataset["height"]}px`;
    measure();
  });
}
window.addEventListener("resize", show);
app.onhostcontextchanged = show;

// The App reports its size to the host on every change by itself (autoResize).
app.connect().then(measure, (error: unknown) => {
  readout.textContent = `Connection error: ${String(error)}`;
});
