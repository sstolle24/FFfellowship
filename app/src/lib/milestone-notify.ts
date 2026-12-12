import "server-only";
import { supabaseService } from "@/lib/supabase/server";
import { sendTemplate } from "@/lib/email";
import { ninetyDoneOn } from "@/lib/celebrations";
import { ninetyStart } from "@/lib/ninety";

type Man = { id: string; first_name: string; primary_leader_id: string | null };

/** His primary leader (or every leader if he has none), plus every admin. */
export async function milestoneRecipients(man: Man): Promise<string[]> {
  const { data } = await supabaseService().from("profiles").select("id, role")
    .in("role", ["leader", "admin"]).eq("status", "active").is("deleted_at", null);
  const staff = data ?? [];
  const leaders = man.primary_leader_id ? [man.primary_leader_id] : staff.map((p) => p.id);
  const admins = staff.filter((p) => p.role === "admin").map((p) => p.id);
  return [...new Set([...leaders, ...admins])].filter((id) => id !== man.id);
}

/**
 * Tells his leaders and the admins that a man hit a milestone. Once per
 * milestone (dedupe), so the daily job and an immediate send can't double up.
 */
export async function notifyLeadersOfMilestone(man: Man, what: string, dedupe: string): Promise<number> {
  let n = 0;
  for (const id of await milestoneRecipients(man)) {
    if (await sendTemplate(id, "member_milestone", { man: man.first_name, man_id: man.id, what }, { dedupeKey: `${man.id}:${dedupe}` })) n++;
  }
  return n;
}

/** Right after he logs a meeting: if that was his 90th, email him and his leaders now (not tomorrow). */
export async function notifyNinetyIfDone(man: Man & { ninety_start_date: string | null; program_start_date: string | null }) {
  const start = ninetyStart(man);
  const { data: logs } = await supabaseService().from("meeting_logs").select("date, counts_90").eq("man_id", man.id).eq("counts_90", true);
  if (!ninetyDoneOn(logs ?? [], start)) return;
  await sendTemplate(man.id, "ninety_complete", {}, { dedupeKey: start ?? "x" });
  await notifyLeadersOfMilestone(man, "completed his 90 in 90", `ninety:${start}`);
}
