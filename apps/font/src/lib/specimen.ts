import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { groupCodepoints, type CharGroup } from "./charmap";
import { toHex } from "./files";
import { parseFont, versionNumber, type FontFile } from "./otf";
import { gridUnit, rasterize } from "./raster";
import { pixelStep } from "./sizes";
import { dosDateTime, zipStore } from "./zip";

/**
 * Everything the site says about the fonts, read at build time from the files that `@forgeron/font`
 * ships (`packages/font/fonts`): the one copy, the site holds none of its own. Forgeron Pixel is
 * parsed glyph by glyph; Forgeron Pixel Mono and Forgeron Text are listed with their sizes and
 * checksums. Only build-time code imports this module (it reads the disk); pages pass what the
 * browser needs as JSON.
 */

const FAMILY = "Forgeron Pixel";
/** The release the site announces: the version the next tag will carry. */
export const RELEASE = "0.4.0";
const WEIGHTS = [
  { style: "Regular", weight: 400 },
  { style: "Medium", weight: 500 },
  { style: "Bold", weight: 700 },
  { style: "Black", weight: 900 },
] as const;
type Style = (typeof WEIGHTS)[number]["style"];

const fontFileName = (style: Style) => `ForgeronPixel-${style}.otf`;
const MONO_FILES = ["Regular", "Bold"].map((style) => `ForgeronPixelMono-${style}.otf`);
const TEXT_FILES = ["ForgeronText[wght].ttf", "ForgeronText[wght].woff2"];
const LICENCE_FILE = "OFL.txt";

/** Where `@forgeron/font` keeps its font files: next to the stylesheet its exports name. */
export const packageFontsDir = () =>
  join(dirname(createRequire(import.meta.url).resolve("@forgeron/font/fonts.css")), "fonts");

/** The URL of a font file on the site, brackets of `[wght]` encoded. */
const fontHref = (name: string) => `/fonts/${name.replace("[", "%5B").replace("]", "%5D")}`;

interface WeightData {
  readonly style: Style;
  readonly weight: number;
  readonly file: string;
  /** Grid unit of the outlines, in font units. */
  readonly unit: number;
  /** Smallest pixel-perfect font size, in CSS px. */
  readonly step: number;
  /** Family and style as written in the file's `name` table. */
  readonly internalName: string;
  /** Per code point: its rows from the ascender to the descender, one character per grid unit. */
  readonly bitmaps: Record<number, string[]>;
  /** Per code point: advance width in font units. */
  readonly advances: Record<number, number>;
  /** Per code point: PostScript glyph name. */
  readonly names: Record<number, string>;
}

interface FileInfo {
  readonly name: string;
  readonly href: string;
  readonly bytes: number;
  readonly sha256: string;
}

export interface Specimen {
  readonly family: string;
  readonly version: string;
  readonly unitsPerEm: number;
  readonly ascender: number;
  readonly descender: number;
  readonly capHeight: number;
  readonly xHeight: number;
  readonly tables: readonly string[];
  readonly glyphCount: number;
  readonly codepoints: readonly number[];
  readonly groups: readonly { group: CharGroup; cps: readonly number[] }[];
  readonly weights: readonly WeightData[];
  readonly files: readonly FileInfo[];
  /** Forgeron Pixel Mono: the fixed-width files, and the version of the face. */
  readonly mono: { readonly version: string; readonly files: readonly FileInfo[] };
  /** Forgeron Text: the variable font in TrueType and WOFF2. */
  readonly text: { readonly version: string; readonly files: readonly FileInfo[] };
  readonly licenceFile: FileInfo;
  readonly archive: FileInfo;
}

const sha256 = (bytes: Uint8Array) => toHex(createHash("sha256").update(bytes).digest());

function weightData(style: Style, weight: number, font: FontFile): WeightData {
  const unit = gridUnit(font);
  const bitmaps: Record<number, string[]> = {};
  const advances: Record<number, number> = {};
  const names: Record<number, string> = {};
  for (const [cp, gid] of font.cmap) {
    const glyph = font.glyphs[gid];
    if (!glyph) continue;
    bitmaps[cp] = rasterize(glyph, unit, font.ascender, font.descender);
    advances[cp] = glyph.advance;
    names[cp] = glyph.name;
  }
  return {
    style,
    weight,
    file: fontFileName(style),
    unit,
    step: pixelStep(font.unitsPerEm, unit),
    internalName: `${font.family} ${font.style}`,
    bitmaps,
    advances,
    names,
  };
}

/** The archive's name: the version of Forgeron Pixel, which names the release of the files. */
const archiveName = (version: string) => `ForgeronFonts-${version}.zip`;

/** The licence file the package ships: the notices of every family, then the OFL. */
export const licenceBytes = (dir = packageFontsDir()) =>
  new Uint8Array(readFileSync(join(dir, LICENCE_FILE)));

/** The version of Forgeron Text, from the `name` table of the TrueType file (`Version 0.1.0`). */
function textVersion(bytes: Uint8Array): string {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tables = view.getUint16(4);
  for (let i = 0; i < tables; i++) {
    const at = 12 + i * 16;
    if (String.fromCharCode(...bytes.subarray(at, at + 4)) !== "name") continue;
    const table = view.getUint32(at + 8);
    const count = view.getUint16(table + 2);
    const strings = table + view.getUint16(table + 4);
    for (let n = 0; n < count; n++) {
      const rec = table + 6 + n * 12;
      if (view.getUint16(rec) !== 3 || view.getUint16(rec + 6) !== 5) continue;
      const start = strings + view.getUint16(rec + 10);
      let out = "";
      for (let j = 0; j < view.getUint16(rec + 8); j += 2)
        out += String.fromCharCode(view.getUint16(start + j));
      return versionNumber(out);
    }
  }
  throw new Error("Forgeron Text has no version in its name table");
}

let cache: { dir: string; specimen: Specimen; archive: Uint8Array<ArrayBuffer> } | null = null;

/** Reads, parses and describes the font files of `dir`. */
export function loadSpecimen(dir = packageFontsDir()): {
  specimen: Specimen;
  archive: Uint8Array<ArrayBuffer>;
} {
  if (cache?.dir === dir) return cache;
  const raw = WEIGHTS.map(({ style }) => {
    const bytes = new Uint8Array(readFileSync(join(dir, fontFileName(style))));
    return { style, bytes, font: parseFont(bytes) };
  });
  const read = (name: string) => new Uint8Array(readFileSync(join(dir, name)));
  const info = (name: string, bytes: Uint8Array): FileInfo => ({
    name,
    href: fontHref(name),
    bytes: bytes.length,
    sha256: sha256(bytes),
  });
  const mono = MONO_FILES.map((name) => ({ name, bytes: read(name) }));
  const text = TEXT_FILES.map((name) => ({ name, bytes: read(name) }));
  const regular = raw[0]!.font;
  const version = versionNumber(regular.version);
  const licence = licenceBytes(dir);
  const folder = `ForgeronFonts-${version}`;
  const archive = zipStore(
    [
      ...raw.map(({ style, bytes }) => ({ name: `${folder}/${fontFileName(style)}`, data: bytes })),
      ...mono.map(({ name, bytes }) => ({ name: `${folder}/${name}`, data: bytes })),
      ...text.map(({ name, bytes }) => ({ name: `${folder}/${name}`, data: bytes })),
      { name: `${folder}/${LICENCE_FILE}`, data: licence },
    ],
    dosDateTime(2026, 12, 20),
  );
  const codepoints = [...regular.cmap.keys()].sort((a, b) => a - b);
  const specimen: Specimen = {
    family: FAMILY,
    version,
    unitsPerEm: regular.unitsPerEm,
    ascender: regular.ascender,
    descender: regular.descender,
    capHeight: regular.capHeight,
    xHeight: regular.xHeight,
    tables: regular.tables.map((t) => t.trim()),
    glyphCount: regular.glyphs.length,
    codepoints,
    groups: groupCodepoints(codepoints),
    weights: raw.map(({ style, font }, i) => weightData(style, WEIGHTS[i]!.weight, font)),
    files: raw.map(({ style, bytes }) => info(fontFileName(style), bytes)),
    mono: {
      version: versionNumber(parseFont(mono[0]!.bytes).version),
      files: mono.map(({ name, bytes }) => info(name, bytes)),
    },
    text: {
      version: textVersion(text[0]!.bytes),
      files: text.map(({ name, bytes }) => info(name, bytes)),
    },
    licenceFile: {
      name: LICENCE_FILE,
      href: `/${LICENCE_FILE}`,
      bytes: licence.length,
      sha256: sha256(licence),
    },
    archive: {
      name: archiveName(version),
      href: `/downloads/${archiveName(version)}`,
      bytes: archive.length,
      sha256: sha256(archive),
    },
  };
  cache = { dir, specimen, archive };
  return cache;
}
