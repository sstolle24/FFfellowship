"use client";
import { useState } from "react";

/**
 * An earned key tag that turns over to show the verse on its back: on hover
 * (mouse), or tap / Enter (phone, keyboard). Screen readers get the verse as text.
 */
export function FlipTag({ front, back, label, verse }: { front: React.ReactNode; back: React.ReactNode; label: string; verse: string }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <button type="button" onClick={() => setFlipped((f) => !f)} aria-pressed={flipped}
      className={`tag-flip rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${flipped ? "is-flipped" : ""}`}
      title="Turn it over to see the verse">
      <span className="tag-flip-inner" aria-hidden="true">
        <span className="tag-face">{front}</span>
        <span className="tag-face tag-back">{back}</span>
      </span>
      <span className="sr-only">{label} key tag. Verse on the back: {verse}</span>
    </button>
  );
}
