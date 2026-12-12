"use client";
import { useState } from "react";

/**
 * Panic Button recipients as checkboxes with a search box (the old list needed
 * Ctrl/⌘-click, which doesn't work on a phone). Hidden rows still submit.
 */
export function PanicPicker({ members, selected }: { members: { id: string; name: string }[]; selected: string[] }) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState(() => new Set(selected));
  const term = q.trim().toLowerCase();
  const toggle = (id: string, on: boolean) => setPicked((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; });
  return (
    <fieldset id="panic" className="scroll-mt-6 space-y-2">
      <legend className="lbl">Panic Button: who else gets your alert</legend>
      <p className="text-xs text-muted">Your AP, sponsor and primary leader always get it. Check anyone else you want reached. The list has men in the
        Directory, the men you walk with, and leaders.</p>
      {members.length > 8 && (
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search names" aria-label="Search names"
          className="field" />
      )}
      <p className="text-xs text-muted" aria-live="polite">{picked.size} picked</p>
      {members.length ? (
        <ul className="grid max-h-72 gap-1 overflow-y-auto rounded-lg border border-line bg-panel p-2 sm:grid-cols-2">
          {members.map((m) => (
            <li key={m.id} hidden={!!term && !m.name.toLowerCase().includes(term) && !picked.has(m.id)}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-navy-2">
                <input type="checkbox" name="panic" value={m.id} checked={picked.has(m.id)} onChange={(e) => toggle(m.id, e.target.checked)}
                  className="h-5 w-5 accent-gold" />
                <span>{m.name}</span>
              </label>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-muted">No one to add yet. Men show up here once they list themselves in the Directory or walk with you.</p>}
    </fieldset>
  );
}
