import { describe, expect, it } from "vitest";
import { dueCelebrations, earnedTags, ninetyDoneOn } from "./celebrations";
import { addDays } from "./time";

const base = { sobrietyStart: null, ninetyStart: null, logs: [], milestones: [], today: "2026-12-12", seen: [] };
const meetings = (start: string, n: number) => Array.from({ length: n }, (_, i) => ({ date: addDays(start, i), counts_90: true }));

describe("milestone celebrations (0033)", () => {
  it("shows his newest key tag while it's fresh, once", () => {
    const c = dueCelebrations({ ...base, sobrietyStart: "2026-11-12" }); // 30 days
    expect(c.map((x) => x.title)).toEqual(["30 days sober!"]);
    expect(c[0].key).toBe("time:2026-11-12:d30");
    expect(dueCelebrations({ ...base, sobrietyStart: "2026-11-12", seen: [c[0].key] })).toEqual([]);
  });

  it("no pop-up for day one, or for a tag earned weeks ago", () => {
    expect(dueCelebrations({ ...base, sobrietyStart: "2026-12-12" })).toEqual([]);
    expect(dueCelebrations({ ...base, sobrietyStart: "2026-07-01" })).toEqual([]); // 90 days was Sep 29
    expect(earnedTags("2026-12-12", "2026-12-12")).toEqual([]);
  });

  it("90 in 90: on the 90th counted meeting, and not for old finishes", () => {
    const logs = [...meetings("2026-09-14", 90), { date: "2026-09-20", counts_90: false }];
    expect(ninetyDoneOn(logs, "2026-09-14")).toBe("2026-12-12");
    expect(ninetyDoneOn(logs.slice(0, 89), "2026-09-14")).toBeNull();
    expect(dueCelebrations({ ...base, ninetyStart: "2026-09-14", logs }).map((x) => x.title)).toEqual(["90 in 90 complete!"]);
    expect(dueCelebrations({ ...base, ninetyStart: "2026-06-01", logs: meetings("2026-06-01", 90) })).toEqual([]);
  });

  it("program milestones while fresh, oldest first", () => {
    const c = dueCelebrations({ ...base, milestones: [
      { type: "fellowship_certified", awarded_at: "2026-12-11T18:00:00Z" },
      { type: "detox21_certified", awarded_at: "2026-12-01T18:00:00Z" },
      { type: "keys_complete", awarded_at: "2026-10-01T18:00:00Z" },
    ] });
    expect(c.map((x) => x.title)).toEqual(["Detox-21 certified", "Fellowship certified"]);
  });
});
