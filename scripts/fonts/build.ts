/**
 * Builds the font files of `packages/font/fonts` with the pinned Python tools of `requirements.txt`.
 *
 *   bun scripts/fonts/build.ts pixel   Forgeron Pixel and Forgeron Pixel Mono, from the glyph table
 *   bun scripts/fonts/build.ts text    Forgeron Text, from Geist (downloads it, checks its SHA-256)
 *   bun scripts/fonts/build.ts         both
 *
 * `FONTS_PYTHON` names the Python of an environment where the requirements are installed
 * (default `python3`):
 *   python3 -m venv "$TMPDIR/fonts-venv" && "$TMPDIR/fonts-venv/bin/pip" install -r scripts/fonts/requirements.txt
 *   FONTS_PYTHON="$TMPDIR/fonts-venv/bin/python" bun scripts/fonts/build.ts
 */
import { spawnSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pixelFaces } from "./pixel.ts";

const root = join(import.meta.dirname, "..", "..");
const out = join(root, "packages", "font", "fonts");
const python = process.env.FONTS_PYTHON ?? "python3";

function run(script: string, ...args: string[]) {
  const result = spawnSync(python, [join(import.meta.dirname, script), ...args], {
    stdio: "inherit",
  });
  if (result.status !== 0) throw new Error(`${script} failed (${result.status})`);
}

const target = process.argv[2] ?? "all";
if (!["all", "pixel", "text"].includes(target)) throw new Error(`unknown target: ${target}`);

if (target !== "text") {
  const work = await mkdtemp(join(tmpdir(), "pixel-"));
  try {
    const spec = join(work, "faces.json");
    await writeFile(spec, JSON.stringify({ faces: pixelFaces() }));
    run("pixel.py", spec, out);
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}
if (target !== "pixel") run("text.py", out);
