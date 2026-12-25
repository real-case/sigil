import type { FollowUpHost } from "../shared/follow-up.js";

/**
 * How the stand-in host treats a follow-up message:
 * - `none`: it declares no `message` capability, so there is no drill-down menu;
 * - `accept`: it takes the message after a short delay;
 * - `refuse`: it answers with `isError`;
 * - `busy`: it never answers, so one message stays in flight and a second is dropped.
 */
export const HOST_MODES = ["none", "accept", "refuse", "busy"] as const;
export type HostMode = (typeof HOST_MODES)[number];

export interface HostLogEntry {
  kind: "message" | "context";
  text: string;
}

/** Long enough to see by hand that a second pick is dropped while one is in flight. */
const ACCEPT_DELAY_MS = 600;

/**
 * A host that records what the widget sends, so drill-down can be tried without
 * Claude. Pass it to `createFollowUp`, which returns null for `none`.
 */
export function fakeHost(mode: HostMode, log: (entry: HostLogEntry) => void = () => {}): FollowUpHost {
  return {
    getHostCapabilities: () => (mode === "none" ? {} : { message: {}, updateModelContext: {} }),
    sendMessage: async ({ content }) => {
      log({ kind: "message", text: content.map((c) => c.text).join("\n") });
      if (mode === "busy") return new Promise(() => {});
      if (mode === "refuse") return { isError: true };
      await new Promise((r) => setTimeout(r, ACCEPT_DELAY_MS));
      return {};
    },
    updateModelContext: async ({ content }) => {
      log({ kind: "context", text: content.map((c) => c.text).join("\n") });
      return {};
    },
  };
}
