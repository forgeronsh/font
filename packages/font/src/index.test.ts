import { describe, expect, it } from "vitest";
import {
  embolden,
  FORGERON_PIXEL,
  FORGERON_SANS,
  GLYPHS,
  glyph,
  textSvg,
  textWidth,
  type Glyph,
} from "./index";

const FRENCH = "àâäçéèêëîïôöùûüÿœæÀÂÄÇÉÈÊËÎÏÔÖÙÛÜŸŒÆ«»€’“”…ß";
const ASCII = Array.from({ length: 0x7f - 0x20 }, (_, i) => String.fromCharCode(0x20 + i)).join("");

const isRectangular = (g: Glyph) => g.rows.every((r) => r.length === g.rows[0]?.length);

describe("the glyph table", () => {
  it("draws every printable ASCII character and the French set", () => {
    expect([...(ASCII + FRENCH)].filter((ch) => !(ch in FORGERON_PIXEL))).toEqual([]);
    expect([...(ASCII + FRENCH)].filter((ch) => !(ch in GLYPHS))).toEqual([]);
  });

  it("keeps every drawing a rectangle of # and . within rows -2 to 8", () => {
    const bad = Object.entries(FORGERON_PIXEL)
      .filter(([, g]) => {
        const width = g.rows[0]?.length ?? 0;
        return (
          !isRectangular(g) ||
          !g.rows.every((r) => /^[#.]+$/.test(r)) ||
          g.top < -2 ||
          g.top + g.rows.length - 1 > 8 ||
          width > 9
        );
      })
      .map(([ch]) => ch);
    expect(bad).toEqual([]);
  });

  it("is squared in Forgeron Pixel and keeps FORGERON_SANS as an alias", () => {
    expect(FORGERON_SANS).toBe(FORGERON_PIXEL);
    expect(FORGERON_PIXEL.O?.rows[0]).toBe("#####");
    expect(GLYPHS.O?.rows[0]).toBe(".###.");
  });

  it("stacks the new accents on their letters like the existing ones", () => {
    expect(FORGERON_PIXEL.ä).toEqual({ top: 1, rows: [".#.#.", ...FORGERON_PIXEL.a!.rows] });
    expect(FORGERON_PIXEL.Ö).toEqual({ top: -1, rows: [".#.#.", ...FORGERON_PIXEL.O!.rows] });
    expect(FORGERON_PIXEL.Ï?.top).toBe(-1);
    expect(FORGERON_PIXEL.ÿ?.rows.length).toBe(FORGERON_PIXEL.y!.rows.length + 1);
  });

  it("draws the ligatures on nine columns that share their middle stem", () => {
    for (const ch of "æœÆŒ") expect(FORGERON_PIXEL[ch]?.rows[0]).toBe("#########");
    expect(FORGERON_PIXEL.œ?.rows.map((r) => r[4])).toEqual([..."#####"]);
  });
});

describe("embolden", () => {
  it("widens each row by one column by default, by two for Black", () => {
    const g: Glyph = { top: 0, rows: ["#.#", ".#."] };
    expect(embolden(g).rows).toEqual(["####", ".##."]);
    expect(embolden(g, 2).rows).toEqual(["#####", ".###."]);
    expect(embolden(g, 0).rows).toEqual(g.rows);
  });
});

describe("textSvg", () => {
  it("sets a text as one path, one column between letters", () => {
    expect(textWidth("AB")).toBe(5 + 1 + 5);
    expect(glyph("¤").rows).toEqual(FORGERON_PIXEL[" "]?.rows ? GLYPHS[" "]?.rows : []);
    expect(textSvg("Forgeron")).toContain('viewBox="0 0 ');
    expect(textSvg("Forgeron", { keepCase: true })).toContain('fill="currentColor"');
  });
});
