import { describe, expect, it } from "vitest";
import { tagVerse, wrapVerse, TAG_VERSES } from "./tag-verses";
import { timeCoins } from "./badges";

describe("key tag verses (keytag report, Dec 2026)", () => {
  it("every tag on the shelf has a verse, through 6 years and beyond", () => {
    const coins = timeCoins("2016-01-01", "2026-12-12"); // ~11 years: JFT through 11 years
    for (const c of coins) expect(tagVerse(c.id), c.id).not.toBeNull();
    expect(Object.keys(TAG_VERSES)).toHaveLength(16);
    expect(tagVerse("y9")).toEqual(TAG_VERSES.y6);
    expect(tagVerse("d30")).toEqual({ ref: "John 8:36", text: "If the Son therefore shall make you free, ye shall be free indeed." });
  });

  it("wraps a verse into short lines without losing words", () => {
    const t = TAG_VERSES.y1.text;
    const lines = wrapVerse(t, 17);
    expect(lines.join(" ")).toBe(t);
    expect(lines.every((l) => l.length <= 17 || !l.includes(" "))).toBe(true);
  });
});
