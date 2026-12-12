/**
 * Milestone celebrations (0033): which pop-ups a man should see. Pure, so the
 * member layout and the tests share it. A pop-up shows once (its key goes into
 * profiles.celebrated) and only while the milestone is fresh, so nobody gets a
 * pile of old ones the first time he signs in.
 */
import { timeCoins, type TimeCoin } from "./badges";
import { countedLogs } from "./ninety";
import { daysBetween } from "./time";

export type Celebration = {
  key: string;
  kind: "time" | "ninety" | "program";
  title: string;
  message: string;
  on: string;
  coin?: TimeCoin;
};

/** How many days after a key tag or program milestone its pop-up still shows. */
export const FRESH_DAYS = 14;
/** 90 in 90: how long after the 90th meeting (meetings can be logged late). */
export const NINETY_FRESH_DAYS = 30;

export const PROGRAM_MILESTONES: Record<string, { title: string; message: string }> = {
  detox21_certified: { title: "Detox-21 certified", message: "All 21 of Key 2 are signed off. That's the foundation of your program." },
  keys_complete: { title: "All 3 Keys complete", message: "You've finished the 3 Keys. Your certification packet goes to a leader next." },
  fellowship_certified: { title: "Fellowship certified", message: "You're certified. Now carry the message to the next man." },
  certified_another: { title: "You sponsored a man to certification", message: "A man you sponsor just got certified. That's what this is all about." },
  ministry_eligible: { title: "Ministry eligible", message: "You've carried the message all the way through. Welcome to ministry." },
};

type Input = {
  sobrietyStart: string | null;
  ninetyStart: string | null;
  logs: { date: string; counts_90?: boolean | null }[];
  milestones: { type: string; awarded_at?: string | null }[];
  today: string;
  seen: string[];
};

/** The date of his 90th counted meeting, or null if he hasn't reached 90. */
export function ninetyDoneOn(logs: Input["logs"], start: string | null): string | null {
  const dates = countedLogs(logs, start).map((l) => l.date).sort();
  return dates.length >= 90 ? dates[89] : null;
}

/** Sobriety key tags worth a pop-up or an email: earned, not day one. */
export function earnedTags(start: string | null, today: string): TimeCoin[] {
  return timeCoins(start, today).filter((c) => c.earned && c.id !== "jft");
}

export function dueCelebrations(p: Input): Celebration[] {
  const out: Celebration[] = [];
  const fresh = (on: string, days: number) => on <= p.today && daysBetween(on, p.today) <= days;

  // Only his newest key tag (two in the window → just the latest).
  const tag = earnedTags(p.sobrietyStart, p.today).at(-1);
  if (tag && fresh(tag.on, FRESH_DAYS)) {
    out.push({
      key: `time:${p.sobrietyStart}:${tag.id}`, kind: "time", on: tag.on, coin: tag,
      title: `${tag.label} sober!`,
      message: "One day at a time, and look where it's added up. Thank God and tell your brothers.",
    });
  }

  const done = ninetyDoneOn(p.logs, p.ninetyStart);
  if (done && fresh(done, NINETY_FRESH_DAYS)) {
    out.push({
      key: `ninety:${p.ninetyStart}`, kind: "ninety", on: done,
      title: "90 in 90 complete!",
      message: "90 meetings in 90 days. You showed up every time, and that's a foundation.",
    });
  }

  for (const m of p.milestones) {
    const meta = PROGRAM_MILESTONES[m.type];
    const on = m.awarded_at?.slice(0, 10);
    if (!meta || !on || !fresh(on, FRESH_DAYS)) continue;
    out.push({ key: `program:${m.type}:${on}`, kind: "program", on, ...meta });
  }

  return out.filter((c) => !p.seen.includes(c.key)).sort((a, b) => a.on.localeCompare(b.on));
}
