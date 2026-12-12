import Link from "next/link";
import { requireUser, isLeader, isSponsorRole } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { Logo } from "@/components/ui";
import { NavLinks } from "@/components/NavLinks";
import { PathGate } from "@/components/PathGate";
import { LockedScreen } from "@/components/LockedScreen";
import { env } from "@/lib/env";
import { Celebration } from "@/components/Celebration";
import { dueCelebrations } from "@/lib/celebrations";
import { ninetyStart } from "@/lib/ninety";
import { todayIn } from "@/lib/time";
import { logOut } from "../(public)/auth-actions";

// Signed-in areas: never in search results (robots.txt also keeps crawlers out).
export const metadata = { robots: { index: false, follow: false } };

export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const me = await requireUser();
  const supabase = await supabaseServer();
  await supabase.rpc("touch_activity");

  // Inactivity lock (0028): only the locked screen until a leader unlocks him.
  if (me.status === "active" && me.locked_at) {
    return (
      <main className="min-h-screen px-4 py-10">
        <div className="mx-auto mb-6 flex max-w-xl items-center justify-between">
          <Link href="/"><Logo size={36} priority /></Link>
          <form action={logOut}><button className="text-sm text-muted hover:text-gold">Log out</button></form>
        </div>
        <LockedScreen first={me.first_name} suspendedUntil={me.lock_reason === "suspended" ? me.suspended_until ?? null : null}
          requested={!!me.unlock_requested_at} />
      </main>
    );
  }

  // "The Path": after Key 1, his 3 men for the week must be named and committed first.
  const { data: gate } = me.status === "active" ? await supabase.rpc("path_gate") : { data: null };
  const path = gate as { required: boolean; week_start?: string } | null;
  const { data: weekContacts } = path?.required
    ? await supabase.from("fishing_contacts").select("slot, name, method, note").eq("man_id", me.id).eq("week_start", path.week_start!)
    : { data: null };

  const active = me.status === "active";

  // Milestone pop-ups (0033): new key tags, 90 in 90, program milestones — once each.
  let celebrations: ReturnType<typeof dueCelebrations> = [];
  if (active && !path?.required) {
    const start = ninetyStart(me);
    const [{ data: logs }, { data: ms }] = await Promise.all([
      start ? supabase.from("meeting_logs").select("date, counts_90").eq("man_id", me.id).eq("counts_90", true).gte("date", start)
        : Promise.resolve({ data: [] }),
      supabase.from("milestones").select("type, awarded_at").eq("man_id", me.id),
    ]);
    celebrations = dueCelebrations({
      sobrietyStart: me.sobriety_start_date, ninetyStart: start, logs: logs ?? [], milestones: ms ?? [],
      today: todayIn(me.timezone), seen: me.celebrated ?? [],
    });
  }
  const links: [string, string][] = active
    ? [
        ["/app", "Dashboard"], ["/app/program", "My Program"], ["/app/meetings", "Meetings & Links"],
        ["/app/ninety", "90 in 90"], ["/app/fishing", "Fishing"],
        ["/app/sponsor", isSponsorRole(me) ? "Sponsor Board" : "Find a Sponsor / AP"], ["/app/brothers", "My Brothers"],
        ["/app/sponsor-desk", "Sponsor Desk"], ["/app/directory", "Directory"],
        ["/app/community", "What's Happening"], ["/app/profile", "Profile & Privacy"],
      ]
    : [["/app", "Dashboard"], ["/app/meetings", "Meetings"], ["/app/community", "What's Happening"], ["/app/profile", "Profile & Privacy"]];

  return (
    <>
    <div className="min-h-screen md:flex" inert={path?.required || undefined}>
      <aside className="no-print border-b border-line bg-navy-2 md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center gap-3 p-4">
          <Link href="/"><Logo size={36} priority /></Link>
          <div className="min-w-0">
            <div className="display truncate text-gold">{me.display_name || me.first_name}</div>
            <div className="text-xs text-muted">{me.status === "pending" ? "Awaiting approval" : "Member"}</div>
          </div>
        </div>
        <NavLinks links={links} />
        <div className="flex gap-3 px-4 pb-4 pt-2 text-sm md:flex-col md:gap-1">
          {isLeader(me) && <Link href="/leader" className="text-gold hover:underline">Leader area →</Link>}
          <form action={logOut}><button className="text-muted hover:text-gold">Log out</button></form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8 xl:px-10">
        {/* One shared, centered content container (1280px) for every page in this area. */}
        <div className="mx-auto w-full max-w-7xl">{children}</div>
      </main>
    </div>
    {celebrations.length > 0 && <Celebration items={celebrations} />}
    {path?.required && (
      <PathGate firstName={me.first_name} weekStart={path.week_start!} contacts={weekContacts ?? []}
        signalUrl={env.signalGroupUrl()} logOut={logOut} />
    )}
    </>
  );
}
