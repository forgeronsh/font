import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadSpecimen, packageFontsDir } from "./specimen";

// The font files are the package's: the site keeps no copy.
const dir = fileURLToPath(new URL("../../../../packages/font/fonts/", import.meta.url));
const { specimen, archive } = loadSpecimen(dir);

describe("loadSpecimen", () => {
  it("describes four weights with their grid and pixel-perfect step", () => {
    expect(specimen.family).toBe("Forgeron Pixel");
    expect(specimen.weights.map((w) => [w.style, w.unit, w.step])).toEqual([
      ["Regular", 100, 10],
      ["Medium", 50, 20],
      ["Bold", 100, 10],
      ["Black", 100, 10],
    ]);
  });

  it("finds the package's font files, and the site keeps none of its own", () => {
    expect(packageFontsDir()).toBe(dir.replace(/\/$/, ""));
  });

  it("counts every mapped character once, in groups that add up", () => {
    const grouped = specimen.groups.reduce((n, g) => n + g.cps.length, 0);
    expect(grouped).toBe(specimen.codepoints.length);
    expect(specimen.glyphCount).toBe(specimen.codepoints.length + 1); // + .notdef
    expect(specimen.groups.find((g) => g.group === "uppercase")?.cps.length).toBe(28); // A-Z, Æ and Œ
  });

  it("rasterises every character over the full line, ascender to descender", () => {
    const regular = specimen.weights[0]!;
    for (const cp of specimen.codepoints) expect(regular.bitmaps[cp]).toHaveLength(11);
    expect(specimen.weights[1]!.bitmaps[0x41]).toHaveLength(22);
  });

  it("lists the files of the three families with sizes and SHA-256", () => {
    expect(specimen.files.map((f) => f.name)).toEqual([
      "ForgeronPixel-Regular.otf",
      "ForgeronPixel-Medium.otf",
      "ForgeronPixel-Bold.otf",
      "ForgeronPixel-Black.otf",
    ]);
    expect(specimen.mono.files.map((f) => f.name)).toEqual([
      "ForgeronPixelMono-Regular.otf",
      "ForgeronPixelMono-Bold.otf",
    ]);
    expect(specimen.text.files.map((f) => f.name)).toEqual([
      "ForgeronText[wght].ttf",
      "ForgeronText[wght].woff2",
    ]);
    expect(specimen.text.files[0]?.href).toBe("/fonts/ForgeronText%5Bwght%5D.ttf");
    expect([specimen.version, specimen.mono.version, specimen.text.version]).toEqual([
      "0.4",
      "0.4",
      "0.1.0",
    ]);
    for (const f of [...specimen.files, ...specimen.mono.files, ...specimen.text.files]) {
      expect(f.bytes).toBeGreaterThan(1000);
      expect(f.sha256).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it("builds an archive that holds every file and the licence", () => {
    expect(specimen.archive.name).toBe("ForgeronFonts-0.4.zip");
    expect(specimen.archive.bytes).toBe(archive.length);
    const text = new TextDecoder("latin1").decode(archive);
    for (const name of [
      "ForgeronPixel-Black.otf",
      "ForgeronPixelMono-Bold.otf",
      "ForgeronText[wght].woff2",
      "OFL.txt",
    ])
      expect(text).toContain(`ForgeronFonts-0.4/${name}`);
    expect(text).toContain("SIL OPEN FONT LICENSE Version 1.1");
    expect(text).toContain("Copyright (c) 2026 forgeron.sh");
    expect(text).toContain("Copyright 2024 The Geist Project Authors");
  });
});
