// Stages @forgeron/font for publication: copies packages/font to a folder, writes the version,
// replaces the fields npm does not apply by itself (the `publishConfig` ones) and checks that the
// build is there. The font files travel with it (`fonts/`, `fonts.css`), as `files` says. Run as `bun scripts/stage-package.ts <version> <out-dir>`; `npm publish <out-dir>`
// then publishes that folder as it is. The repository keeps 0.0.0: a release is a tag, not a commit.
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

const SEMVER = /^\d+\.\d+\.\d+$/;

type Manifest = Record<string, unknown> & {
  name: string;
  publishConfig?: Record<string, unknown>;
  devDependencies?: Record<string, string>;
};

export function stageManifest(manifest: Manifest, version: string): Manifest {
  if (!SEMVER.test(version)) throw new Error(`the version is X.Y.Z, without the v: ${version}`);
  const out: Manifest = { ...manifest, version };
  delete out.private;
  Object.assign(out, manifest.publishConfig);
  delete out.publishConfig;
  out.publishConfig = { access: "public" };
  delete out.devDependencies;
  return out;
}

if (import.meta.main) {
  const [version, outDir] = process.argv.slice(2);
  if (!version || !outDir)
    throw new Error("usage: bun scripts/stage-package.ts <version> <out-dir>");
  const src = join(import.meta.dirname, "..", "packages", "font");
  const manifest = JSON.parse(await readFile(join(src, "package.json"), "utf8")) as Manifest;
  const staged = stageManifest(manifest, version);
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  await cp(join(src, "dist"), join(outDir, "dist"), { recursive: true });
  await cp(join(src, "fonts"), join(outDir, "fonts"), { recursive: true });
  await cp(join(src, "fonts.css"), join(outDir, "fonts.css"));
  await cp(join(src, "README.md"), join(outDir, "README.md"));
  await cp(join(import.meta.dirname, "..", "LICENSE"), join(outDir, "LICENSE"));
  await writeFile(join(outDir, "package.json"), `${JSON.stringify(staged, null, 2)}\n`);
  console.log(`staged ${staged.name}@${version} in ${outDir}`);
}
