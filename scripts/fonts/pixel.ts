/**
 * Forgeron Pixel as outlines: turns the glyph table of `@forgeron/font` into the faces of the font
 * files (Regular, Medium, Bold and Black, and the fixed-width Mono), as closed straight-line
 * contours in font units. `pixel.py` writes the files from them. Pure functions: no file, no clock.
 */
import { FORGERON_PIXEL, type Glyph } from "../../packages/font/src/index.ts";

export type Point = readonly [x: number, y: number];

/** One grid pixel in font units. Row 6 of the table sits on the baseline (y = 0). */
const PIXEL = 100;
const BASELINE_ROW = 6;
/** The cell of a fixed-width glyph: five columns and the gap that follows them. */
const MONO_COLUMNS = 6;
const MONO_ADVANCE = MONO_COLUMNS * PIXEL;
const NOTDEF_ADVANCE = 600;
/** The no-break space shares the drawing of the space, as a glyph of its own. */
const NBSP = 0xa0;

interface FaceGlyph {
  readonly name: string;
  readonly unicode: readonly number[];
  readonly advance: number;
  readonly contours: readonly (readonly Point[])[];
}

export interface Face {
  readonly file: string;
  readonly family: string;
  readonly style: string;
  readonly weight: number;
  readonly fixedPitch: boolean;
  readonly notdefAdvance: number;
  readonly avgWidth: number;
  readonly glyphs: readonly FaceGlyph[];
}

/**
 * The outline of the ink of a bitmap whose first row is row `top` of the pixel grid, drawn on a grid
 * `scale` times finer than a pixel and starting at font unit `left`. Edges between two inked cells
 * cancel, so a shape is one contour and a counter another; outside contours run counter-clockwise
 * (the CFF convention), counters clockwise, collinear points are dropped. Cells that touch only at
 * a corner stay two shapes.
 */
export function traceOutline(rows: readonly string[], top: number, scale = 1, left = 0): Point[][] {
  const cell = PIXEL / scale;
  const ink = (c: number, r: number) => rows[r]?.[c] === "#";
  // Directed cell edges with the ink on their left, by start point.
  const edges = new Map<string, Point[]>();
  const put = (a: Point, b: Point) => {
    const key = `${a[0]},${a[1]}`;
    edges.set(key, [...(edges.get(key) ?? []), b]);
  };
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (!ink(c, r)) continue;
      const x0 = left + c * cell;
      const x1 = x0 + cell;
      const y1 = ((BASELINE_ROW + 1) * scale - (top * scale + r)) * cell;
      const y0 = y1 - cell;
      if (!ink(c, r + 1)) put([x0, y0], [x1, y0]);
      if (!ink(c + 1, r)) put([x1, y0], [x1, y1]);
      if (!ink(c, r - 1)) put([x1, y1], [x0, y1]);
      if (!ink(c - 1, r)) put([x0, y1], [x0, y0]);
    }
  });

  const contours: Point[][] = [];
  const starts = [...edges.keys()].sort((a, b) => {
    const [ax = 0, ay = 0] = a.split(",").map(Number);
    const [bx = 0, by = 0] = b.split(",").map(Number);
    return ay - by || ax - bx;
  });
  for (const startKey of starts) {
    while ((edges.get(startKey)?.length ?? 0) > 0) {
      const [sx = 0, sy = 0] = startKey.split(",").map(Number);
      const start: Point = [sx, sy];
      const points: Point[] = [start];
      let at = start;
      let heading: Point = [0, 0];
      for (;;) {
        const options = edges.get(`${at[0]},${at[1]}`) ?? [];
        const here = at;
        // Where two shapes meet at a corner, turn left first: they stay apart.
        const turn = (to: Point) =>
          heading[0] * Math.sign(to[1] - here[1]) - heading[1] * Math.sign(to[0] - here[0]);
        options.sort((a, b) => turn(b) - turn(a));
        const next = options.shift();
        if (!next) break;
        heading = [Math.sign(next[0] - at[0]), Math.sign(next[1] - at[1])];
        at = next;
        if (at[0] === start[0] && at[1] === start[1]) break;
        points.push(at);
      }
      contours.push(dropCollinear(points));
    }
  }
  return contours;
}

function dropCollinear(points: Point[]): Point[] {
  return points.filter((p, i) => {
    const a = points[(i + points.length - 1) % points.length];
    const b = points[(i + 1) % points.length];
    if (!a || !b) return true;
    return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) !== 0;
  });
}

interface Weight {
  readonly style: string;
  readonly weight: number;
  /** Grid divisions per pixel: Medium is drawn on half pixels. */
  readonly scale: number;
  /** Embolden shift, in grid divisions: half a pixel for Medium, one for Bold, two for Black. */
  readonly shift: number;
}

const WEIGHTS: readonly Weight[] = [
  { style: "Regular", weight: 400, scale: 1, shift: 0 },
  { style: "Medium", weight: 500, scale: 2, shift: 1 },
  { style: "Bold", weight: 700, scale: 1, shift: 1 },
  { style: "Black", weight: 900, scale: 1, shift: 2 },
];

/**
 * Pixel bold that keeps the counters open. Every ink run of a row grows `shift` cells to the right
 * (as `embolden` of the glyph table does), but never into the last empty cell before the next run:
 * a one-cell gap stays a gap, so the three stems of "m" or the arms of "w" and "M" do not fill in
 * at Bold and Black. Rows grow by `shift` cells, as with `embolden`.
 */
export function boldRows(rows: readonly string[], shift: number): string[] {
  return rows.map((row) => {
    const out = [...row, ...Array<string>(shift).fill(".")];
    const runs = [...row.matchAll(/#+/g)];
    runs.forEach((run, i) => {
      const end = run.index + run[0].length; // first cell after the run
      const next = runs[i + 1]?.index;
      // The run may grow up to one cell short of the next run; the last run grows freely.
      const limit =
        next === undefined ? end + shift : Math.min(end + shift, Math.max(end, next - 1));
      for (let c = end; c < limit; c++) out[c] = "#";
    });
    return out.join("");
  });
}

/**
 * The letters whose strokes cannot grow in place: m, w, M and W have one-cell gaps, so their stems
 * stay thin when `boldRows` keeps the counters open. Drawn wider instead, with the gaps kept, by
 * shift (1 = Bold, 2 = Black), in the proportional faces only (a fixed-width cell has no room).
 */
const rep = (row: string, n: number) => Array<string>(n).fill(row);
const WIDE_BOLD: Record<number, Record<string, readonly string[]>> = {
  1: {
    m: ["########", ...rep("##.##.##", 4)],
    w: ["##...##", "##...##", "##.#.##", "##.#.##", ".##.##."],
    M: ["##...##", "###.###", "##.#.##", "##.#.##", ...rep("##...##", 3)],
    W: [...rep("##...##", 3), "##.#.##", "##.#.##", "###.###", "##...##"],
  },
  2: {
    m: ["###########", ...rep("###.###.###", 4)],
    w: ["###...###", "###...###", "###.#.###", "###.#.###", ".###.###."],
    M: ["###...###", "####.####", "###.#.###", "###.#.###", ...rep("###...###", 3)],
    W: [...rep("###...###", 3), "###.#.###", "###.#.###", "####.####", "###...###"],
  },
};

const glyphName = (cp: number) => `u${cp.toString(16).toUpperCase().padStart(4, "0")}`;
const width = (g: Glyph) => g.rows[0]?.length ?? 0;

const sorted = (table: Record<string, Glyph>) =>
  Object.entries(table)
    .map(([ch, glyph]) => ({ cp: ch.codePointAt(0) ?? 0, glyph }))
    .sort((a, b) => a.cp - b.cp);

/** Each pixel as `n` by `n` cells. */
const stretch = (rows: readonly string[], n: number) =>
  rows.flatMap((r) => Array<string>(n).fill([...r].map((ch) => ch.repeat(n)).join("")));

/** Spaces and no-break spaces: same drawing, a glyph each. */
const codePointsOf = (cp: number): number[][] => (cp === 0x20 ? [[0x20], [NBSP]] : [[cp]]);

/**
 * A proportional weight: the table emboldened by `shift` grid divisions, then one pixel of space
 * after it, as the site has always drawn it.
 */
function proportional(w: Weight): Face {
  const glyphs: FaceGlyph[] = [];
  for (const { cp, glyph } of sorted(FORGERON_PIXEL)) {
    const fine = stretch(glyph.rows, w.scale);
    const wide = w.scale === 1 ? WIDE_BOLD[w.shift]?.[String.fromCodePoint(cp)] : undefined;
    const rows = wide ?? (w.shift > 0 ? boldRows(fine, w.shift) : fine);
    const contours = traceOutline(rows, glyph.top, w.scale);
    const columns = (rows[0]?.length ?? 0) + w.scale;
    for (const unicode of codePointsOf(cp))
      glyphs.push({
        name: glyphName(unicode[0] ?? cp),
        unicode,
        advance: (columns * PIXEL) / w.scale,
        contours,
      });
  }
  return face("ForgeronPixel", "Forgeron Pixel", w, false, glyphs);
}

/**
 * Ligatures drawn for the proportional face are nine columns wide: a fixed-width cell has room for
 * five. These are the same four letters on three-column bowls that share their middle column.
 */
const MONO_LIGATURES: Record<string, Glyph> = {
  æ: { top: 2, rows: ["#####", "..#.#", "#####", "#.#..", "#####"] },
  œ: { top: 2, rows: ["#####", "#.#.#", "#.###", "#.#..", "#####"] },
  Æ: { top: 0, rows: ["#####", "#.#..", "#.#..", "####.", "#.#..", "#.#..", "#.###"] },
  Œ: { top: 0, rows: ["#####", "#.#..", "#.#..", "#.##.", "#.#..", "#.#..", "#####"] },
};

/** The glyph of the fixed-width face for `ch`: the drawing, or the narrow ligature. */
export function monoGlyph(ch: string, glyph: Glyph): Glyph {
  return MONO_LIGATURES[ch] ?? glyph;
}

/**
 * A fixed-width weight: every advance is six columns, and a glyph is centred on whole pixels in
 * them (a glyph of odd width sits one column to the left of the middle). Bold widens a glyph by a
 * column first, so a five-column letter fills the whole cell.
 */
function mono(w: Weight): Face {
  const glyphs: FaceGlyph[] = [];
  for (const { cp, glyph: drawn } of sorted(FORGERON_PIXEL)) {
    const g = monoGlyph(String.fromCodePoint(cp), drawn);
    const bolded = w.shift > 0 ? { top: g.top, rows: boldRows(g.rows, w.shift) } : g;
    const left = Math.floor((MONO_COLUMNS - width(bolded)) / 2);
    const contours = traceOutline(bolded.rows, bolded.top, 1, left * PIXEL);
    for (const unicode of codePointsOf(cp))
      glyphs.push({
        name: glyphName(unicode[0] ?? cp),
        unicode,
        advance: MONO_ADVANCE,
        contours,
      });
  }
  return face("ForgeronPixelMono", "Forgeron Pixel Mono", w, true, glyphs);
}

function face(
  filePrefix: string,
  family: string,
  w: Weight,
  fixedPitch: boolean,
  glyphs: FaceGlyph[],
): Face {
  const total = glyphs.reduce((sum, g) => sum + g.advance, 0);
  return {
    file: `${filePrefix}-${w.style}.otf`,
    family,
    style: w.style,
    weight: w.weight,
    fixedPitch,
    notdefAdvance: NOTDEF_ADVANCE,
    avgWidth: fixedPitch ? MONO_ADVANCE : Math.round(total / Math.max(1, glyphs.length)),
    glyphs,
  };
}

/** The faces of the font files: Forgeron Pixel in four weights, Forgeron Pixel Mono in two. */
export function pixelFaces(): Face[] {
  const by = (style: string) => {
    const w = WEIGHTS.find((x) => x.style === style);
    if (!w) throw new Error(`no weight ${style}`);
    return w;
  };
  return [...WEIGHTS.map(proportional), mono(by("Regular")), mono(by("Bold"))];
}
