/** App-side checks for the sequential program and Steven's Oct 2026 polish list. */
import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { programBadges } from "./badges";

vi.mock("server-only", () => ({}));
const { loadProgram, nextStep } = await import("./program");
const { daysLabel } = await import("./time");
const { isActive } = await import("./nav");

const mod = (key: string, order_no: number) => ({ id: key, key, order_no, title: key, description: null });
const step = (module_id: string, order_no: number, extra: object = {}) => ({
  id: `${module_id}-${order_no}`, module_id, order_no, item_number: module_id === "key_2" ? order_no : null,
  title: `${module_id} ${order_no}`, description: null, turn_in: false, gate_type: "triple",
  requires_upload: false, due_day: null, helper: null, ...extra,
});
const prog = (step_id: string, status: string) => ({ id: `sp-${step_id}`, step_id, man_id: "m", status });

function fakeDb(tables: Record<string, unknown[]>) {
  return {
    from(t: string) {
      const res = Promise.resolve({ data: tables[t] ?? [], error: null });
      const chain: Record<string, unknown> = { then: res.then.bind(res) };
      for (const k of ["select", "order", "eq", "in"]) chain[k] = () => chain;
      chain.maybeSingle = () => Promise.resolve({ data: (tables[t] ?? [])[0] ?? null, error: null });
      return chain;
    },
  } as unknown as SupabaseClient;
}

function program(progress: { step_id: string; status: string }[], watched: string[] = [], milestones: string[] = []) {
  const steps = [
    step("welcome", 1, { gate_type: "self" }),
    step("key_1", 1, { gate_type: "self", helper: { type: "worksheet" }, title: "Fishing worksheet" }),
    step("key_1", 2, { gate_type: "self_ap" }),
    ...[1, 2, 3, 4].map((n) => step("key_2", n, n === 2 ? { helper: { background: true } } : n === 4 ? { helper: { type: "cover_sheet" } } : {})),
  ];
  return loadProgram(fakeDb({
    program_modules: [mod("welcome", 1), mod("key_1", 2), mod("key_2", 3)],
    program_steps: steps,
    step_progress: progress.map((p) => prog(p.step_id, p.status)),
    videos: [1, 2, 3].map((n) => ({ id: `v${n}`, module_id: "key_1", order_no: n, title: `Video ${n}`, video_url: null })),
    video_progress: watched.map((v) => ({ video_id: v, watched_at: "2026-10-01", notes: null })),
    milestones: milestones.map((type) => ({ type })),
  }), "m");
}

describe("My Program lock notes (mirror of app.lock_reason)", () => {
  it("a locked key hides behind 'Finish Key N first.'", async () => {
    const p = await program([{ step_id: "welcome-1", status: "open" }]);
    expect(p.byKey.key_1.unlocked).toBe(false);
    expect(p.byKey.key_1.lockNote).toBe("Finish Module 0 first.");
    expect(p.byKey.key_2.lockNote).toBe("Finish Key 1 first.");
    expect(p.byKey.key_2.steps.every((s) => s.lockNote === "Finish Key 1 first.")).toBe(true);
  });

  it("Key 1 opens with its videos, one at a time; the worksheet waits for all 3", async () => {
    const p = await program([{ step_id: "welcome-1", status: "self_initialed" }], ["v1"]);
    const k1 = p.byKey.key_1;
    expect(k1.unlocked).toBe(true);
    expect(k1.videos.map((v) => v.lockNote)).toEqual([null, null, "Watch Video 2 first."]);
    expect(k1.steps[0].lockNote).toBe("Watch the 3 videos first.");
    expect(k1.steps[1].lockNote).toBe("Finish the Fishing worksheet first.");
    expect(nextStep(p).label).toBe("Watch Video 2");
  });

  it("Key 2 items open together; only the AP review (cover sheet) waits, and background items don't count", async () => {
    const base = [{ step_id: "welcome-1", status: "self_initialed" }, { step_id: "key_1-1", status: "self_initialed" },
      { step_id: "key_1-2", status: "ap_initialed" }];
    const p = await program([...base, { step_id: "key_2-1", status: "open" }, { step_id: "key_2-2", status: "open" },
      { step_id: "key_2-3", status: "open" }, { step_id: "key_2-4", status: "locked" }], ["v1", "v2", "v3"]);
    expect(p.byKey.key_2.steps.map((s) => s.lockNote)).toEqual([null, null, null, "Finish your part of #1, #3 first."]);
    const q = await program([...base, { step_id: "key_2-1", status: "self_initialed" }, { step_id: "key_2-2", status: "open" },
      { step_id: "key_2-3", status: "returned" }, { step_id: "key_2-4", status: "open" }], ["v1", "v2", "v3"]);
    expect(q.byKey.key_2.steps.map((s) => s.lockNote)).toEqual([null, null, null, null]);
  });

  it("the dashboard's next step links to the real item page (was a 404 → console error)", async () => {
    const p = await program([{ step_id: "welcome-1", status: "open" }]);
    expect(nextStep(p).href).toBe("/app/step/sp-welcome-1");
  });
});

describe("polish", () => {
  it("only the current sidebar page is highlighted", () => {
    expect(isActive("/app/sponsor-desk", "/app/sponsor")).toBe(false);
    expect(isActive("/app/sponsor-desk", "/app/sponsor-desk")).toBe(true);
    expect(isActive("/app/sponsor", "/app/sponsor")).toBe(true);
    expect(isActive("/app/program", "/app")).toBe(false);
    expect(isActive("/leader/men/123", "/leader/men")).toBe(true);
  });

  it("day counts read sensibly", () => {
    expect(daysLabel(null)).toBe("No sobriety date set");
    expect(daysLabel(1)).toBe("1 day");
    expect(daysLabel(42)).toBe("42 days");
  });
});

describe("videos and key meanings (Oct 2026 follow-up)", () => {
  it("video links/passcodes load only for his own My Program (links: true)", async () => {
    const calls: string[] = [];
    const base = fakeDb({
      program_modules: [mod("key_1", 2)],
      videos: [{ id: "v1", module_id: "key_1", order_no: 1, title: "Video 1" }],
    });
    const db = { ...base, from: base.from, rpc: (fn: string) => { calls.push(fn); return Promise.resolve({ data: [{ video_id: "v1", video_url: "https://x.example/1", passcode: "pc" }] }); } } as unknown as SupabaseClient;
    const other = await loadProgram(db, "m");
    expect(calls).toEqual([]);
    expect(other.byKey.key_1.videos[0]).toMatchObject({ video_url: null, passcode: null });
    const mine = await loadProgram(db, "m", { links: true });
    expect(calls).toEqual(["video_links"]);
    expect(mine.byKey.key_1.videos[0]).toMatchObject({ video_url: "https://x.example/1", passcode: "pc" });
  });

  it("each key carries its meaning from the 3 Keys graphic", async () => {
    const { KEY_INFO, keyInfoFor, PROGRAM_PROMISE } = await import("./keys");
    expect(KEY_INFO.key_1).toMatchObject({ kingdom: "Real Repentance" });
    expect(KEY_INFO.key_2).toMatchObject({ kingdom: "Putting on the Full Armour" });
    expect(KEY_INFO.key_3).toMatchObject({ kingdom: "Preparing for the Harvest" });
    expect(keyInfoFor("key_3_part_1")).toBe(KEY_INFO.key_3);
    expect(keyInfoFor("key_3_part_2")).toBeNull(); // shown once, on Part 1
    expect(PROGRAM_PROMISE).toMatch(/as little as 2-4 weeks/);
    const { readFileSync } = await import("node:fs");
    const how = readFileSync(new URL("../app/(public)/how-it-works/page.tsx", import.meta.url), "utf8");
    expect(how).toMatch(/PROGRAM_PROMISE/);
    expect(how).toMatch(/KEY_INFO\.key_1/);
    expect(readFileSync(new URL("../app/(public)/page.tsx", import.meta.url), "utf8")).toMatch(/KEY_INFO/);
  });

  it("no real video links or passcodes are committed (the repo is public)", async () => {
    const { execSync } = await import("node:child_process");
    const hits = execSync(
      `git grep --untracked -nIiE "zoom\\.us/rec|vimeo\\.com/[0-9]|passcode\\s*[:=]\\s*[\\"'][^\\"']{4,}[\\"']" -- . ':!*.test.ts' ':!node_modules' ':!.next' || true`,
      { cwd: new URL("../..", import.meta.url).pathname, encoding: "utf8" });
    expect(hits.trim()).toBe("");
  });
});

describe("certification packet: Key 1 reflections", () => {
  it("one entry per video, in order, with text/file/date — missing ones flagged", async () => {
    const { packetReflections } = await import("./program");
    const base = fakeDb({
      program_modules: [mod("key_1", 2)],
      videos: [1, 2, 3].map((n) => ({ id: `v${n}`, module_id: "key_1", order_no: n, title: `Video ${n}` })),
      video_progress: [
        { video_id: "v1", watched_at: "2026-10-01", reflection: "God showed me…", reflection_file_path: null, reflection_at: "2026-10-01T15:00:00Z" },
        { video_id: "v2", watched_at: "2026-10-02", reflection: null, reflection_file_path: "m/v2/1/page.pdf", reflection_at: "2026-10-02T15:00:00Z" },
      ],
    });
    const db = { from: base.from, storage: { from: () => ({ createSignedUrl: (p: string) => Promise.resolve({ data: { signedUrl: `https://signed/${p}` } }) }) } } as unknown as SupabaseClient;
    const p = await loadProgram(db, "m");
    expect(packetReflections(p.byKey.key_1)).toEqual([
      { videoId: "v1", title: "Video 1", text: "God showed me…", fileName: null, fileUrl: null, savedAt: "2026-10-01T15:00:00Z", missing: false },
      { videoId: "v2", title: "Video 2", text: null, fileName: "page.pdf", fileUrl: "https://signed/m/v2/1/page.pdf", savedAt: "2026-10-02T15:00:00Z", missing: false },
      { videoId: "v3", title: "Video 3", text: null, fileName: null, fileUrl: null, savedAt: null, missing: true },
    ]);
  });

  it("the packet shows them before the Fishing worksheet, with 'No reflection on file' for gaps", async () => {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync(new URL("../app/app/packet/[manId]/page.tsx", import.meta.url), "utf8");
    expect(src.indexOf("Key 1 — Video reflections")).toBeGreaterThan(0);
    expect(src.indexOf("Key 1 — Video reflections")).toBeLessThan(src.indexOf('title="Key 1 — Fishing worksheet"'));
    expect(src).toMatch(/No reflection on file/);
    expect(src).toMatch(/packetReflections\(program\.byKey\.key_1\)/);
  });
});

describe("Key 3 opens at 17 of the 21 signed off (mirror of app.key3_open, 0032)", () => {
  const k3 = (k2: string[], stage = "key_2") => {
    const steps = [step("key_1", 1, { gate_type: "self" }), ...k2.map((_, i) => step("key_2", i + 1)), step("key_3_part_1", 1)];
    return loadProgram(fakeDb({
      program_modules: [mod("key_1", 1), mod("key_2", 2), mod("key_3_part_1", 3)],
      program_steps: steps,
      step_progress: [prog("key_1-1", "self_initialed"), ...k2.map((st, i) => prog(`key_2-${i + 1}`, st)), prog("key_3_part_1-1", "locked")],
      profiles: [{ stage }],
    }), "m");
  };
  const mix = (signed: number, rest: string) => Array.from({ length: 21 }, (_, i) => (i < signed ? "leader_initialed" : rest));

  it("his own initials don't count; 16 signed off is still locked; 17 opens it", async () => {
    expect((await k3(mix(0, "self_initialed"))).byKey.key_3_part_1.lockNote)
      .toBe("Get 17 of the 21 Key 2 items signed off first (0 signed off so far).");
    expect((await k3(mix(16, "ap_initialed"))).byKey.key_3_part_1.lockNote)
      .toBe("Get 17 of the 21 Key 2 items signed off first (16 signed off so far).");
    expect((await k3(mix(17, "open"))).byKey.key_3_part_1.unlocked).toBe(true);
  });

  it("men already in Key 3 keep it open", async () => {
    expect((await k3(mix(16, "self_initialed"), "key_3")).byKey.key_3_part_1.unlocked).toBe(true);
  });
});

describe("Key 2 follow-ups (certified at 17, the rest still open)", () => {
  const load = (k2: string[], certified: boolean) => {
    const steps = [step("key_1", 1, { gate_type: "self" }), ...k2.map((_, i) => step("key_2", i + 1))];
    return loadProgram(fakeDb({
      program_modules: [mod("key_1", 1), mod("key_2", 2)],
      program_steps: steps,
      step_progress: [prog("key_1-1", "self_initialed"), ...k2.map((st, i) => prog(`key_2-${i + 1}`, st))],
      milestones: certified ? [{ type: "detox21_certified" }] : [],
      profiles: [{ stage: "key_3" }],
    }), "m");
  };
  const k2 = Array.from({ length: 21 }, (_, i) => ([9, 17, 20, 21].includes(i + 1) ? (i + 1 === 9 ? "self_initialed" : "open") : "leader_initialed"));

  it("lists the items not signed off once Key 2 is certified, and none before", async () => {
    const { key2FollowUps } = await import("./program");
    expect(key2FollowUps(await load(k2, true)).map((s) => s.item_number)).toEqual([9, 17, 20, 21]);
    expect(key2FollowUps(await load(k2, false))).toEqual([]);
    expect(key2FollowUps(await load(Array(21).fill("leader_initialed"), true))).toEqual([]);
  });

  it("weekly jobs use the same rule from plain rows", async () => {
    const { followUpNumbers } = await import("./program");
    expect(followUpNumbers([
      { item_number: 21, status: "ap_initialed", gate_type: "triple" },
      { item_number: 3, status: "leader_initialed", gate_type: "triple" },
      { item_number: 10, status: null, gate_type: "triple" },
    ])).toEqual([10, 21]);
  });

  it("the Key 2 badge says how many are left", async () => {
    const { programBadges } = await import("./badges");
    const b = programBadges({ key1Done: true, key2Done: true, key3Done: false, milestones: [], key2Left: 4 });
    expect(b.find((x) => x.id === "key2")).toMatchObject({ earned: true, note: "4 pending", pending: 4 });
    expect(programBadges({ key1Done: true, key2Done: true, key3Done: false, milestones: [] }).find((x) => x.id === "key2")!.note).toBeUndefined();
  });
});

describe("follow-ups don't hold up the next step", () => {
  it("a certified man's next step is Key 3, not a Key 2 follow-up", async () => {
    const { nextStep: next } = await import("./program");
    const steps = [step("key_2", 1), step("key_2", 2), step("key_3_part_1", 1, { title: "Bill's Story worksheet — Part 1" })];
    const load = (certified: boolean) => loadProgram(fakeDb({
      program_modules: [mod("key_2", 1), mod("key_3_part_1", 2)], program_steps: steps,
      step_progress: [prog("key_2-1", "leader_initialed"), prog("key_2-2", "open"), prog("key_3_part_1-1", "open")],
      milestones: certified ? [{ type: "detox21_certified" }] : [], profiles: [{ stage: "key_3" }],
    }), "m");
    expect(next(await load(true)).label).toBe("Bill's Story worksheet — Part 1");
    expect(next(await load(false)).label).toBe("#2 key_2 2");
  });
});

describe("Key 2 badge lights up at 17 signed off", () => {
  const k2 = (signed: number) => programBadges({ key1Done: true, key2Done: false, key3Done: false, milestones: [], key2Signed: signed, key2Left: 21 - signed })
    .find((x) => x.id === "key2")!;
  it("16 signed off: not yet", () => expect(k2(16)).toMatchObject({ earned: false, pending: undefined, note: undefined }));
  it("17 signed off: lit, with 4 pending", () => expect(k2(17)).toMatchObject({ earned: true, pending: 4, note: "4 pending" }));
  it("all 21: lit, no marker", () => expect(k2(21)).toMatchObject({ earned: true, pending: undefined }));
});
