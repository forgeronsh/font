import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { embolden as emboldenGlyph, FORGERON_PIXEL, type Glyph } from "@forgeron/font";
import { parseFont, runCharstring, versionNumber } from "./otf";
import { embolden, gridUnit, rasterize, scanRuns, stretchColumns } from "./raster";

// The font files are the package's: the site keeps no copy.
const dir = fileURLToPath(new URL("../../../../packages/font/fonts/", import.meta.url));
const load = (file: string) => parseFont(new Uint8Array(readFileSync(`${dir}${file}.otf`)));
const regular = load("ForgeronPixel-Regular");
const medium = load("ForgeronPixel-Medium");
const bold = load("ForgeronPixel-Bold");
const black = load("ForgeronPixel-Black");
const monoRegular = load("ForgeronPixelMono-Regular");
const monoBold = load("ForgeronPixelMono-Bold");

const glyphOf = (font: typeof regular, ch: string) => {
  const gid = font.cmap.get(ch.codePointAt(0) ?? 0);
  const glyph = gid === undefined ? undefined : font.glyphs[gid];
  if (!glyph) throw new Error(`no glyph for ${ch}`);
  return glyph;
};

describe("runCharstring", () => {
  it("reads the width, moves and lines of a Type 2 charstring", () => {
    // 600 0 700 rmoveto · 0 -700 rlineto · 100 0 rlineto · endchar
    const enc = (n: number) => (n >= -107 && n <= 107 ? [n + 139] : [28, (n >> 8) & 255, n & 255]);
    const bytes = new Uint8Array([
      ...enc(600),
      ...enc(0),
      ...enc(700),
      21,
      ...enc(0),
      ...enc(-700),
      5,
      ...enc(100),
      ...enc(0),
      5,
      14,
    ]);
    const { width, contours } = runCharstring(bytes);
    expect(width).toBe(600);
    expect(contours).toEqual([
      [
        [0, 700],
        [0, 0],
        [100, 0],
      ],
    ]);
  });

  it("refuses curves rather than guessing", () => {
    expect(() => runCharstring(new Uint8Array([139, 139, 21, 8]))).toThrow(/Unsupported/);
  });
});

describe("parseFont on the shipped files", () => {
  it("reads the metrics of the 5-pixel grid", () => {
    expect(regular.unitsPerEm).toBe(1000);
    expect([regular.ascender, regular.capHeight, regular.xHeight, regular.descender]).toEqual([
      900, 700, 500, -200,
    ]);
    expect(regular.tables.map((t) => t.trim())).toContain("CFF");
  });

  it("maps the same characters in every weight, and in the fixed-width faces", () => {
    expect(regular.cmap.size).toBeGreaterThan(140);
    for (const font of [medium, bold, black, monoRegular, monoBold])
      expect([...font.cmap.keys()]).toEqual([...regular.cmap.keys()]);
    expect(glyphOf(regular, "A").name).toBe("u0041");
  });

  it("carries the names Forgeron Pixel and Forgeron Pixel Mono in its name table", () => {
    expect([regular, medium, bold, black].map((f) => f.family)).toEqual(
      Array(4).fill("Forgeron Pixel"),
    );
    expect([regular, medium, bold, black].map((f) => f.style)).toEqual([
      "Regular",
      "Medium",
      "Bold",
      "Black",
    ]);
    expect([regular, medium, bold, black].map((f) => f.weightClass)).toEqual([400, 500, 700, 900]);
    expect([monoRegular, monoBold].map((f) => `${f.family} ${f.style} ${f.weightClass}`)).toEqual([
      "Forgeron Pixel Mono Regular 400",
      "Forgeron Pixel Mono Bold 700",
    ]);
    expect(versionNumber(regular.version)).toBe("0.4");
  });

  it("keeps the metrics of the 5-pixel grid in every file", () => {
    for (const font of [medium, bold, black, monoRegular, monoBold])
      expect([
        font.unitsPerEm,
        font.ascender,
        font.capHeight,
        font.xHeight,
        font.descender,
      ]).toEqual([1000, 900, 700, 500, -200]);
  });
});

describe("the grid in the files", () => {
  it("draws Regular, Bold and Black on whole pixels and Medium on half pixels", () => {
    expect(gridUnit(regular)).toBe(100);
    expect(gridUnit(bold)).toBe(100);
    expect(gridUnit(black)).toBe(100);
    expect(gridUnit(medium)).toBe(50);
    expect(gridUnit(monoRegular)).toBe(100);
    expect(gridUnit(monoBold)).toBe(100);
  });

  it("rasterises A back to its pixels, with one column of spacing", () => {
    expect(rasterize(glyphOf(regular, "A"), 100, 900, -200)).toEqual([
      "......",
      "......",
      "#####.",
      "#...#.",
      "#...#.",
      "#####.",
      "#...#.",
      "#...#.",
      "#...#.",
      "......",
      "......",
    ]);
  });

  it("has Bold stems of two pixels, Black stems of three, and Medium stems of one and a half", () => {
    expect(scanRuns(glyphOf(regular, "H"), 150, 50)).toEqual([
      [0, 100],
      [400, 500],
    ]);
    expect(scanRuns(glyphOf(medium, "H"), 150, 50)).toEqual([
      [0, 150],
      [400, 550],
    ]);
    expect(scanRuns(glyphOf(bold, "H"), 150, 50)).toEqual([
      [0, 200],
      [400, 600],
    ]);
    expect(scanRuns(glyphOf(black, "H"), 150, 50)).toEqual([
      [0, 300],
      [400, 700],
    ]);
  });

  it("derives Bold from Regular with a one-pixel embolden, Black with a two-pixel one and Medium with a half-pixel one, without closing a gap", () => {
    const runs = (row: string) => (row.match(/#+/g) ?? []).length;
    // m, w, M and W cannot grow in place: they are drawn wider, with their gaps kept.
    const WIDE = new Set("mwMW");
    for (const cp of regular.cmap.keys()) {
      const ch = String.fromCodePoint(cp);
      const reg = rasterize(glyphOf(regular, ch), 100, 900, -200).map((r) => r.slice(0, -1));
      const m = rasterize(glyphOf(medium, ch), 50, 900, -200);
      const halves = embolden(stretchColumns(reg, 2)).flatMap((r) => [`${r}..`, `${r}..`]);
      expect([ch, ...m]).toEqual([ch, ...halves]);
      for (const [face, shift] of [
        [bold, 1],
        [black, 2],
      ] as const) {
        const got = rasterize(glyphOf(face, ch), 100, 900, -200);
        // Every stem of the regular letter is still a stem (drawn wider for m, w, M and W).
        const stems = WIDE.has(ch) ? Math.max(...got.map(runs)) : Math.max(...reg.map(runs));
        expect([ch, stems]).toEqual([ch, Math.max(...reg.map(runs))]);
        if (WIDE.has(ch)) continue;
        const full = embolden(reg, shift).map(
          (r) => `${r}${".".repeat(got[0]!.length - r.length)}`,
        );
        got.forEach((row, i) => {
          // Never more ink than the plain embolden, never less than the regular drawing, and no
          // row loses a stem or a counter: the gaps stay open.
          expect([ch, i, [...row].every((c, x) => c !== "#" || full[i]![x] === "#")]).toEqual([
            ch,
            i,
            true,
          ]);
          expect([ch, i, [...reg[i]!].every((c, x) => c !== "#" || row[x] === "#")]).toEqual([
            ch,
            i,
            true,
          ]);
          expect([ch, i, runs(row) >= runs(reg[i]!)]).toEqual([ch, i, true]);
        });
      }
    }
  });

  it("keeps the three stems of m open in Bold and Black", () => {
    const rows = (font: typeof regular) => rasterize(glyphOf(font, "m"), 100, 900, -200);
    expect(rows(bold).filter((r) => r.includes("##.##.##"))).toHaveLength(4);
    expect(rows(black).filter((r) => r.includes("###.###.###"))).toHaveLength(4);
  });
});

/** The rows of a glyph of the table over the whole line (rows -2 to 8), as the font rasterises. */
function tableRows(g: Glyph, width: number, offset = 0): string[] {
  const rows: string[] = [];
  for (let n = -2; n <= 8; n++) {
    const i = n - g.top;
    const row = i >= 0 && i < g.rows.length ? g.rows[i]! : "";
    rows.push(".".repeat(offset) + row.padEnd(width - offset, "."));
  }
  return rows;
}

describe("the files are the glyph table", () => {
  it("draws every glyph of the table, and nothing else, in Regular", () => {
    expect(regular.cmap.size).toBe(Object.keys(FORGERON_PIXEL).length + 1); // + the no-break space
    for (const [ch, g] of Object.entries(FORGERON_PIXEL)) {
      const width = (g.rows[0]?.length ?? 0) + 1;
      expect([ch, ...rasterize(glyphOf(regular, ch), 100, 900, -200)]).toEqual([
        ch,
        ...tableRows(g, width),
      ]);
    }
  });

  it("covers printable ASCII and the French set", () => {
    const wanted = [
      ...Array.from({ length: 0x7f - 0x20 }, (_, i) => String.fromCharCode(0x20 + i)),
      ..."àâäçéèêëîïôöùûüÿœæÀÂÄÇÉÈÊËÎÏÔÖÙÛÜŸŒÆ«»€’“”…ß",
    ];
    expect(wanted.filter((ch) => !regular.cmap.has(ch.codePointAt(0) ?? 0))).toEqual([]);
  });

  it("gives the no-break space the width of the space", () => {
    expect(glyphOf(regular, "\u00a0").advance).toBe(glyphOf(regular, " ").advance);
  });
});

describe("Forgeron Pixel Mono", () => {
  it("gives every glyph the same advance, six columns", () => {
    for (const font of [monoRegular, monoBold]) {
      expect(new Set(font.glyphs.map((g) => g.advance))).toEqual(new Set([600]));
      expect(monoRegular.cmap.size).toBe(regular.cmap.size);
    }
  });

  it("centres each drawing on whole pixels in the cell", () => {
    for (const ch of ["A", "i", "l", "m", "t", "É", ".", "-"]) {
      const g = FORGERON_PIXEL[ch]!;
      const w = g.rows[0]?.length ?? 0;
      const left = Math.floor((6 - w) / 2);
      expect([ch, ...rasterize(glyphOf(monoRegular, ch), 100, 900, -200)]).toEqual([
        ch,
        ...tableRows(g, 6, left),
      ]);
    }
  });

  it("is Regular emboldened by one pixel in Bold, and keeps every glyph inside the cell", () => {
    for (const ch of ["A", "i", "t", ".", "É"]) {
      const g = emboldenGlyph(FORGERON_PIXEL[ch]!);
      const left = Math.floor((6 - (g.rows[0]?.length ?? 0)) / 2);
      expect([ch, ...rasterize(glyphOf(monoBold, ch), 100, 900, -200)]).toEqual([
        ch,
        ...tableRows(g, 6, left),
      ]);
    }
    for (const font of [monoRegular, monoBold])
      for (const g of font.glyphs)
        for (const c of g.contours) for (const [x] of c) expect(x >= 0 && x <= 600).toBe(true);
  });
});
