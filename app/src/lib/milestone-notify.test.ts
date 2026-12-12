/** Leader/admin milestone emails: who gets them, what they say, once each. */
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const sent: { to: string; vars: Record<string, unknown>; dedupe?: string }[] = [];
vi.mock("@/lib/email", () => ({
  sendTemplate: vi.fn(async (to: string, _t: string, vars: Record<string, unknown>, o: { dedupeKey?: string }) => {
    sent.push({ to, vars, dedupe: o?.dedupeKey }); return true;
  }),
}));
const tables: Record<string, Record<string, unknown>[]> = {};
vi.mock("@/lib/supabase/server", () => ({
  supabaseService: () => ({
    from(t: string) {
      let rows = tables[t] ?? [];
      const chain: Record<string, unknown> = {
        select: () => chain, order: () => chain, limit: () => chain, is: () => chain,
        eq: (k: string, v: unknown) => { rows = rows.filter((r) => r[k] === v); return chain; },
        in: (k: string, v: unknown[]) => { rows = rows.filter((r) => v.includes(r[k])); return chain; },
        single: () => Promise.resolve({ data: rows[0] ?? null }),
        maybeSingle: () => Promise.resolve({ data: rows[0] ?? null }),
        then: (f: (x: unknown) => unknown) => Promise.resolve({ data: rows }).then(f),
      };
      return chain;
    },
  }),
}));
const { notifyProgramMilestone } = await import("./milestone-notify");

beforeEach(() => {
  sent.length = 0;
  tables.profiles = [
    { id: "mike", first_name: "Mike", primary_leader_id: "larry", role: "member", status: "active" },
    { id: "joe", first_name: "Joe", primary_leader_id: null, role: "member", status: "active" },
    { id: "larry", first_name: "Larry", role: "leader", status: "active" },
    { id: "lou", first_name: "Lou", role: "leader", status: "active" },
    { id: "ann", first_name: "Ann", role: "admin", status: "active" },
  ];
  tables.milestones = [{ man_id: "mike", type: "certified_another", related_man_id: "joe" }];
});

describe("program milestone emails to leaders and admins", () => {
  it("his primary leader and every admin, with the milestone in words", async () => {
    await notifyProgramMilestone("mike", "detox21_certified");
    expect(sent.map((s) => s.to).sort()).toEqual(["ann", "larry"]);
    expect(sent[0].vars).toMatchObject({ man: "Mike", man_id: "mike", what: "is Detox-21 certified (all 21 of Key 2 signed off)" });
    expect(sent[0].dedupe).toBe("mike:program:detox21_certified");
  });

  it("every leader when he has no primary leader; skips ones already emailed for review", async () => {
    await notifyProgramMilestone("joe", "keys_complete", ["lou"]);
    expect(sent.map((s) => s.to).sort()).toEqual(["ann", "larry"]);
  });

  it("sponsoring a man through names him and is once per man", async () => {
    await notifyProgramMilestone("mike", "certified_another");
    expect(sent[0].vars.what).toBe("sponsored Joe to certification");
    expect(sent[0].dedupe).toBe("mike:program:certified_another:joe");
  });

  it("ignores unknown milestones", async () => {
    expect(await notifyProgramMilestone("mike", "nope")).toBe(0);
    expect(sent).toEqual([]);
  });
});
