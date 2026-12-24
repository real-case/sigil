import { createRoot } from "react-dom/client";
import { installThemeStyles, renderForcedThemeCss } from "../shared/theme.js";
import { BarePreset, loadFonts, parsePresetRequest } from "./BarePreset.js";
import { Sandbox } from "./Sandbox.js";
import "../shared/styles.css";
import "./sandbox.css";

installThemeStyles();

// Inject the forced-theme override CSS once. The sandbox toggles
// `<html data-sigil-theme="…">` to drive it.
if (typeof document !== "undefined" && !document.getElementById("sigil-forced-theme")) {
  const el = document.createElement("style");
  el.id = "sigil-forced-theme";
  el.textContent = renderForcedThemeCss();
  document.head.appendChild(el);
}

const container = document.getElementById("root");
if (container) {
  const root = createRoot(container);
  const request = parsePresetRequest(window.location.search);
  if (request === null) {
    root.render(<Sandbox />);
  } else if (request instanceof Error) {
    document.documentElement.dataset["ready"] = "error";
    root.render(<p role="alert">{request.message}</p>);
  } else {
    void loadFonts().then(() => root.render(<BarePreset request={request} />));
  }
}
