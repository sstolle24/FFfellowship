import Link from "next/link";
import { Scripture } from "@/components/Scripture";
import type { Program } from "@/lib/program";
import { dueDate, key2FollowUps, KEY3_OPENS_AT } from "@/lib/program";
import type { Profile } from "@/lib/types";
import { StepRow } from "@/components/StepParts";
import { Badge, Card, Notice } from "@/components/ui";
import { VideoCheck } from "@/components/VideoCheck";
import { CopyButton } from "@/components/CopyButton";
import { KeyMeaning } from "@/components/KeyMeaning";
import { keyInfoFor } from "@/lib/keys";
import { WorksheetDownload } from "@/components/WorksheetDownload";

/** Each Key's color from the 3 Keys poster: Key 1 green, Key 2 blue, Key 3 gold (title color stays readable). */
const KEY_COLOR: Partial<Record<string, { bar: string; tint: string; title: string }>> = {
  key_1: { bar: "#2e9d4f", tint: "#e9f7ee", title: "#1d6b37" },
  key_2: { bar: "#1f6fd1", tint: "#e8f1fc", title: "#1a4f96" },
  key_3_part_1: { bar: "#c9962e", tint: "#fbf3e0", title: "#7a5410" },
  key_3_part_2: { bar: "#c9962e", tint: "#fbf3e0", title: "#7a5410" },
};

/** The whole program for one man. `self` shows his own video check-offs; others see read-only status. */
export function ProgramView({ man, program, names, self, key2Closing }: {
  man: Profile; program: Program; names: Record<string, string>; self: boolean; key2Closing?: string;
}) {
  const href = (id?: string) => (id ? `/app/step/${id}` : undefined);
  const followUps = key2FollowUps(program);
  return (
    <div className="space-y-8">
      {program.modules.map((m) => {
        const k2done = m.key === "key_2" && m.done;
        const color = KEY_COLOR[m.key];
        return (
          <section key={m.id} id={m.key} className={`scroll-mt-6 ${color ? "rounded-r-xl border-l-8 py-3 pl-4 pr-2" : ""}`}
            style={color ? { borderLeftColor: color.bar } : undefined}>
            <div className={`mb-3 flex flex-wrap items-center gap-3 ${color ? "-ml-4 rounded-r-lg py-2 pl-4 pr-3" : ""}`}
              style={color ? { background: color.tint } : undefined}>
              <h2 className={`text-xl ${color ? "" : "text-gold"}`} style={color ? { color: color.title } : undefined}>{m.title}</h2>
              {k2done && followUps.length ? <Badge tone="gold">Certified · {followUps.length} follow-up{followUps.length === 1 ? "" : "s"} left</Badge>
                : m.done ? <Badge tone="ok">Complete</Badge> : m.unlocked ? <Badge tone="gold">Open</Badge> : <Badge>Locked</Badge>}
            </div>
            {keyInfoFor(m.key) && <KeyMeaning info={keyInfoFor(m.key)!} />}
            {!m.unlocked ? (
              // Locked key: no instructions, videos or items — just what opens it.
              <p className="text-sm text-muted">{m.lockNote}{m.key === "key_3_part_1" || m.key === "key_3_part_2" ? "" : " It opens once every item there is signed off."}</p>
            ) : (
              <div className="space-y-3">
                {m.description && m.key !== "key_3_part_2" && (
                  <details className="rounded-lg border border-line bg-panel p-3 text-sm">
                    <summary className="cursor-pointer text-muted">Read the instructions</summary>
                    <div className="mt-3 max-w-prose whitespace-pre-line leading-relaxed"><Scripture text={m.description} /></div>
                  </details>
                )}
                {self && m.key === "key_3_part_1" && <WorksheetDownload />}
                {m.key === "key_2" && !m.done && (
                  <div role="note" className="rounded-xl border border-amber-500/70 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950">
                    <span aria-hidden="true" className="mr-1">⚠</span><strong>Heads up:</strong> Key 3 opens once {KEY3_OPENS_AT} of {self ? "your" : "his"} 21 are signed off (about 80%).
                    Opening Key 3 early does <strong>not</strong> mean {self ? "you're" : "he's"} certified. Key 2 still has to be certified by a leader
                    ({KEY3_OPENS_AT} of the 21 signed off) before the certification packet opens. Finish as many of the 21 as {self ? "you" : "he"} can before
                    moving on — they&apos;re the foundation of {self ? "your" : "his"} program.
                  </div>
                )}
                {m.key === "key_3_part_1" && !program.byKey.key_2.done && (
                  <div role="note" className="rounded-xl border border-amber-500/70 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950">
                    <span aria-hidden="true" className="mr-1">⚠</span><strong>Key 2 isn&apos;t finished yet</strong> — {program.byKey.key_2.steps.filter((s) => s.progress?.status === "leader_initialed").length} of 21 signed off.
                    Keep working the 21 alongside Key 3. Certification waits for a leader to certify Key 2 ({KEY3_OPENS_AT} of the 21 signed off).
                  </div>
                )}

                {m.videos.length > 0 && (
                  <div className={`grid gap-3 ${m.videos.length === 1 ? "max-w-2xl" : "md:grid-cols-3"}`}>
                    {m.videos.map((v) => v.lockNote ? (
                      <Card key={v.id} className="p-4 opacity-60">
                        <div className="flex items-center justify-between gap-2">
                          <span className="display text-ink">{v.title}</span>
                          <Badge>Locked</Badge>
                        </div>
                        <p className="mt-2 text-xs text-muted">{v.lockNote}</p>
                      </Card>
                    ) : (
                      <Card key={v.id} className="p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="display text-ink">{v.title}</span>
                          {v.watched_at && <Badge tone="ok">Watched</Badge>}
                        </div>
                        {self && (v.video_url ? (
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <a href={v.video_url} target="_blank" rel="noopener noreferrer"
                              className="rounded-lg bg-gold px-3 py-1.5 text-sm font-semibold text-navy hover:brightness-110">Watch</a>
                            {v.passcode && <CopyButton value={v.passcode} />}
                          </div>
                        ) : (
                          <p className="mt-2 text-xs text-muted">Link coming soon — ask your leader.</p>
                        ))}
                        {self && v.passcode && <p className="mt-1 text-xs text-muted">Passcode: <span className="select-all font-mono text-ink">{v.passcode}</span></p>}
                        {self ? (
                          <VideoCheck videoId={v.id} manId={man.id} watched={!!v.watched_at} notes={v.notes ?? ""}
                            notesPart2={v.notes_part2 ?? ""} twoParts={m.key === "key_3_part_1"}
                            reflection={v.reflection ?? ""} reflectionFile={v.reflection_file_path} reflectionUrl={v.reflection_url}
                            needsReflection={m.key === "key_1"} />
                        ) : (
                          <>
                            {m.key === "key_3_part_1" ? (
                              <>
                                {v.notes && <p className="mt-2 whitespace-pre-line text-sm text-muted"><span className="block text-xs uppercase tracking-widest">Part 1 notes</span>{v.notes}</p>}
                                {v.notes_part2 && <p className="mt-2 whitespace-pre-line text-sm text-muted"><span className="block text-xs uppercase tracking-widest">Part 2 notes</span>{v.notes_part2}</p>}
                              </>
                            ) : v.notes && <p className="mt-2 whitespace-pre-line text-sm text-muted">{v.notes}</p>}
                            {m.key === "key_1" && (v.reflection || v.reflection_file_path ? (
                              <div className="mt-3 rounded-lg border border-line p-3 text-sm">
                                <div className="text-xs uppercase tracking-widest text-muted">Reflection</div>
                                {v.reflection && <p className="mt-1 whitespace-pre-line">{v.reflection}</p>}
                                {v.reflection_url && <a href={v.reflection_url} className="mt-1 inline-block text-gold underline" rel="noopener noreferrer">{v.reflection_file_path?.split("/").pop()}</a>}
                              </div>
                            ) : <p className="mt-2 text-xs italic text-muted">No reflection yet.</p>)}
                          </>
                        )}
                      </Card>
                    ))}
                  </div>
                )}

                {k2done && followUps.length > 0 ? (
                  <>
                    {/* Key 2 follow-ups: certified at 17, the rest still to sign off. Reminders only. */}
                    <div className="space-y-2 rounded-xl border border-amber-500/70 bg-amber-50/60 p-3">
                      <h3 className="font-semibold text-amber-950">Follow-ups ({followUps.length})</h3>
                      <p className="text-sm text-amber-950">
                        Key 2 is certified. {self ? "Finish these when you can" : "He still has these to finish"} — they&apos;re the foundation
                        of {self ? "your" : "his"} program. {self ? "You'll" : "He'll"} get a weekly reminder until they&apos;re signed off.
                      </p>
                      {followUps.map((s) => (
                        <StepRow key={s.id} step={s} names={names} href={s.lockNote ? undefined : href(s.progress?.id)}
                          due={dueDate(man.program_start_date, s.due_day)} lockedNote={s.lockNote ?? undefined} />
                      ))}
                    </div>
                    <h3 className="pt-2 text-sm uppercase tracking-widest text-muted">Signed off</h3>
                    <div className="space-y-2">
                      {m.steps.filter((s) => !followUps.includes(s)).map((s) => (
                        <StepRow key={s.id} step={s} names={names} href={s.lockNote ? undefined : href(s.progress?.id)}
                          due={dueDate(man.program_start_date, s.due_day)} lockedNote={s.lockNote ?? undefined} />
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="space-y-2">
                    {m.steps.map((s) => (
                      <StepRow key={s.id} step={s} names={names} href={s.lockNote ? undefined : href(s.progress?.id)}
                        due={dueDate(man.program_start_date, s.due_day)} lockedNote={s.lockNote ?? undefined} />
                    ))}
                  </div>
                )}

                {m.key === "key_2" && (
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <Link href={`/app/cover-sheet/${man.id}`} className="text-gold underline">Printable cover sheet</Link>
                    {!k2done && m.steps.every((s) => s.progress?.status === "leader_initialed") && (
                      <Badge tone="gold">All 21 signed off — waiting on a leader to certify</Badge>
                    )}
                  </div>
                )}
                {k2done && key2Closing && <Notice>{key2Closing}</Notice>}
                {m.key === "certification" && (
                  <Link href={`/app/packet/${man.id}`} className="text-sm text-gold underline">View the assembled certification packet</Link>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
