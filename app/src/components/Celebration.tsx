"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Celebration as C } from "@/lib/celebrations";
import { KeyTag } from "@/components/Badges";
import { markCelebrated } from "@/app/app/actions";

const COLORS = ["#e2b443", "#fbe7a1", "#f2401c", "#1fb84a", "#4b6cf0", "#ffffff"];
// Fixed positions (not random) so the server and browser render the same confetti.
const PIECES = Array.from({ length: 36 }, (_, i) => ({
  left: (i * 37) % 100, delay: ((i * 7) % 12) / 10, dur: 2.6 + ((i * 13) % 10) / 10,
  color: COLORS[i % COLORS.length], size: 6 + (i % 4) * 2, round: i % 3 === 0,
}));

function Medal({ c }: { c: C }) {
  if (c.coin) return <KeyTag c={c.coin} />;
  const label = c.kind === "ninety" ? "90" : "★";
  return (
    <svg viewBox="0 0 120 120" className="h-28 w-28 sm:h-32 sm:w-32" aria-hidden="true">
      <defs>
        <linearGradient id="cel-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbe7a1" /><stop offset="0.45" stopColor="#e2b443" /><stop offset="1" stopColor="#a8761c" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="54" fill="url(#cel-gold)" stroke="#8a5f12" strokeWidth="3" />
      <circle cx="60" cy="60" r="44" fill="none" stroke="#8a5f12" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.6" />
      <text x="60" y={c.kind === "ninety" ? 72 : 78} textAnchor="middle" fontSize={c.kind === "ninety" ? 40 : 52} fontWeight="700"
        fontFamily="Georgia, 'Times New Roman', serif" fill="#5b3d06">{label}</text>
      {c.kind === "ninety" && <text x="60" y="92" textAnchor="middle" fontSize="12" fontWeight="700" fill="#5b3d06" letterSpacing="1">IN 90</text>}
    </svg>
  );
}

/** One animated pop-up per new milestone; "Amen!" marks it seen (once, on any device). */
export function Celebration({ items }: { items: C[] }) {
  const [i, setI] = useState(0);
  const [, start] = useTransition();
  const btn = useRef<HTMLButtonElement>(null);
  const c = items[i];

  useEffect(() => { btn.current?.focus(); }, [i]);

  if (!c) return null;
  const close = () => {
    start(() => { void markCelebrated(c.key); });
    setI((n) => n + 1);
  };

  return (
    <div className="celebrate fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true"
      aria-labelledby="cel-title" aria-describedby="cel-msg" onKeyDown={(e) => e.key === "Escape" && close()}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {PIECES.map((p, n) => (
          <span key={n} className="confetti" style={{
            left: `${p.left}%`, width: p.size, height: p.round ? p.size : p.size * 1.6, background: p.color,
            borderRadius: p.round ? "50%" : 2, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`,
          }} />
        ))}
      </div>
      <div key={c.key} className="celebrate-card relative w-full max-w-sm rounded-2xl border border-gold/60 bg-navy-2 p-6 text-center shadow-2xl">
        <div className="celebrate-medal mx-auto mb-3 flex justify-center"><Medal c={c} /></div>
        <p className="text-xs uppercase tracking-widest text-muted">Milestone</p>
        <h2 id="cel-title" className="display mt-1 text-2xl text-gold">{c.title}</h2>
        <p id="cel-msg" className="mt-3 leading-relaxed">{c.message}</p>
        <button ref={btn} type="button" onClick={close} className="mt-5 inline-flex w-full items-center justify-center rounded-lg bg-gold px-4 py-3 text-base font-semibold text-navy transition hover:bg-gold-hi">
          {i + 1 < items.length ? "Amen! Next" : "Amen!"}
        </button>
      </div>
    </div>
  );
}
