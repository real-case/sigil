import { describe, expect, it } from "vitest";
import { createFollowUp } from "../widgets/shared/follow-up.js";
import { fakeHost } from "../widgets/sandbox/fake-host.js";

describe("fakeHost", () => {
  it("offers no channel when the host takes no messages", () => {
    expect(createFollowUp(fakeHost("none"))).toBeNull();
  });

  it("reports whether the question was taken", async () => {
    expect(await createFollowUp(fakeHost("accept"))!.ask("Why?")).toBe(true);
    expect(await createFollowUp(fakeHost("refuse"))!.ask("Why?")).toBe(false);
  });

  it("drops a second question while a busy host holds the first", async () => {
    const sent: string[] = [];
    const channel = createFollowUp(fakeHost("busy", (e) => sent.push(e.text)))!;
    void channel.ask("First");
    expect(await channel.ask("Second")).toBe(false);
    expect(sent).toEqual(["First"]);
  });
});
