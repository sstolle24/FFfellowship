/**
 * The verse on the back of each sobriety key tag (KJV excerpts), from the
 * "Recovery keytag collection" report (Dec 2026). These are the CURRENT picks,
 * not final approval — change a line here to change the tag. Tags after 6 years
 * reuse the 6-year verse.
 */
export const TAG_VERSES: Record<string, { ref: string; text: string }> = {
  jft: { ref: "Joshua 24:15", text: "Choose you this day whom ye will serve." },
  w1: { ref: "James 4:7", text: "Resist the devil, and he will flee from you." },
  w2: { ref: "James 4:8", text: "Draw nigh to God, and he will draw nigh to you." },
  d21: { ref: "Romans 6:14", text: "For sin shall not have dominion over you." },
  d30: { ref: "John 8:36", text: "If the Son therefore shall make you free, ye shall be free indeed." },
  d60: { ref: "Romans 12:2", text: "Be ye transformed by the renewing of your mind." },
  d90: { ref: "Ephesians 6:11", text: "Put on the whole armour of God." },
  m6: { ref: "John 15:4", text: "Abide in me, and I in you." },
  m9: { ref: "Galatians 6:9", text: "Let us not be weary in well doing." },
  y1: { ref: "2 Corinthians 5:17", text: "Old things are passed away; behold, all things are become new." },
  m18: { ref: "John 3:30", text: "He must increase, but I must decrease." },
  y2: { ref: "Galatians 6:2", text: "Bear ye one another's burdens." },
  y3: { ref: "Matthew 4:19", text: "Follow me, and I will make you fishers of men." },
  y4: { ref: "John 21:17", text: "Feed my sheep." },
  y5: { ref: "John 15:12", text: "That ye love one another, as I have loved you." },
  y6: { ref: "John 15:8", text: "Herein is my Father glorified, that ye bear much fruit." },
};

export function tagVerse(id: string): { ref: string; text: string } | null {
  if (TAG_VERSES[id]) return TAG_VERSES[id];
  return /^y\d+$/.test(id) ? TAG_VERSES.y6 : null;
}

/** Splits a verse into lines of about `max` characters (for the small tag back). */
export function wrapVerse(text: string, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const w of text.split(/\s+/)) {
    if (line && (line + " " + w).length > max) { lines.push(line); line = w; } else line = line ? `${line} ${w}` : w;
  }
  if (line) lines.push(line);
  return lines;
}
