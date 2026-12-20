import { describe, expect, it } from "vitest";
import { monoGlyph, pixelFaces, traceOutline, type Point } from "./pixel.ts";

const area = (c: readonly Point[]) =>
  c.reduce((sum, p, i) => {
    const q = c[(i + 1) % c.length];
    return q ? sum + (p[0] * q[1] - q[0] * p[1]) / 2 : sum;
  }, 0);

describe("traceOutline", () => {
  it("draws a stem as one rectangle of font units, bottom of row 6 on the baseline", () => {
    expect(traceOutline(["#", "#"], 5)).toEqual([
      [
        [0, 0],
        [100, 0],
        [100, 200],
        [0, 200],
      ],
    ]);
  });

  it("makes a ring of an outside contour (counter-clockwise) and a counter (clockwise)", () => {
    const ring = traceOutline(["###", "#.#", "###"], 4);
    expect(ring.map(area).sort((a, b) => a - b)).toEqual([-10000, 90000]);
  });

  it("keeps two pixels that touch at a corner as two shapes", () => {
    expect(traceOutline(["#.", ".#"], 5)).toHaveLength(2);
  });

  it("drops collinear points and traces on a finer grid", () => {
    expect(traceOutline(["###"], 6)[0]).toHaveLength(4);
    expect(traceOutline(["##"], 6, 2)[0]?.[1]).toEqual([100, 50]);
  });
});

describe("pixelFaces", () => {
  const faces = pixelFaces();

  it("lists Forgeron Pixel in four weights and Forgeron Pixel Mono in two", () => {
    expect(faces.map((f) => `${f.family}/${f.style}/${f.weight}/${f.file}`)).toEqual([
      "Forgeron Pixel/Regular/400/ForgeronPixel-Regular.otf",
      "Forgeron Pixel/Medium/500/ForgeronPixel-Medium.otf",
      "Forgeron Pixel/Bold/700/ForgeronPixel-Bold.otf",
      "Forgeron Pixel/Black/900/ForgeronPixel-Black.otf",
      "Forgeron Pixel Mono/Regular/400/ForgeronPixelMono-Regular.otf",
      "Forgeron Pixel Mono/Bold/700/ForgeronPixelMono-Bold.otf",
    ]);
  });

  it("spaces each weight by one pixel after its drawing, and the Mono at a fixed 600", () => {
    const advance = (style: string, family: string, cp: number) =>
      faces
        .find((f) => f.style === style && f.family === family)
        ?.glyphs.find((g) => g.unicode.includes(cp))?.advance;
    // H is five columns.
    expect(advance("Regular", "Forgeron Pixel", 0x48)).toBe(600);
    expect(advance("Medium", "Forgeron Pixel", 0x48)).toBe(650);
    expect(advance("Bold", "Forgeron Pixel", 0x48)).toBe(700);
    expect(advance("Black", "Forgeron Pixel", 0x48)).toBe(800);
    expect(advance("Regular", "Forgeron Pixel", 0x49)).toBe(400); // I, three columns
    for (const face of faces.filter((f) => f.fixedPitch))
      expect(new Set(face.glyphs.map((g) => g.advance))).toEqual(new Set([600]));
  });

  it("has the same characters in every face, with the no-break space", () => {
    const sets = faces.map((f) => f.glyphs.flatMap((g) => g.unicode).sort((a, b) => a - b));
    for (const set of sets) expect(set).toEqual(sets[0]);
    expect(sets[0]).toContain(0xa0);
  });

  it("narrows the ligatures to five columns in the fixed-width faces", () => {
    for (const ch of "æœÆŒ") {
      const g = monoGlyph(ch, { top: 0, rows: ["#########"] });
      expect(g.rows.every((r) => r.length === 5)).toBe(true);
    }
  });
});
