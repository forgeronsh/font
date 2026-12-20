// publint on each packed package, as it will be published (UI-18): `bun pm pack` writes the
// tarball, the package's `publishConfig` fields (exports, main, types...) replace the workspace
// ones, as the publishing tool does, and publint checks the result. A finding fails the script.
// It also checks that every relative @import and url() of the packed CSS points at a packed file:
// publint does not read CSS, and a file left out of `files` is a 404 in the browser.
import { existsSync } from "node:fs";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { publint } from "publint";
import { formatMessage } from "publint/utils";

const root = join(import.meta.dirname, "..", "packages");
const dirs: string[] = [];
for (const name of await readdir(root)) {
  const manifest = join(root, name, "package.json");
  const pkg = JSON.parse(await readFile(manifest, "utf8").catch(() => "null"));
  if (pkg?.publishConfig?.exports) dirs.push(name);
}

const CSS_REF = /@import\s+(?:url\()?["']([^"']+)["']|url\(\s*["']?([^"')]+)["']?\s*\)/g;

async function missingCssRefs(pkgDir: string): Promise<string[]> {
  const missing: string[] = [];
  for (const file of await readdir(pkgDir, { recursive: true })) {
    if (!file.endsWith(".css")) continue;
    const css = await readFile(join(pkgDir, file), "utf8");
    for (const match of css.matchAll(CSS_REF)) {
      const ref = (match[1] ?? match[2] ?? "").split(/[?#]/)[0] ?? "";
      if (!ref.startsWith(".")) continue;
      const target = join(pkgDir, dirname(file), ref);
      if (!existsSync(target)) missing.push(`${file} -> ${relative(pkgDir, target)}`);
    }
  }
  return missing;
}

let failed = false;
for (const name of dirs) {
  const work = await mkdtemp(join(tmpdir(), "publint-"));
  try {
    const pack = Bun.spawnSync(["bun", "pm", "pack", "--destination", work, "--quiet"], {
      cwd: join(root, name),
    });
    if (pack.exitCode !== 0) throw new Error(`pack of ${name} failed: ${pack.stderr.toString()}`);
    const tarball = (await readdir(work)).find((file) => file.endsWith(".tgz"));
    if (!tarball) throw new Error(`pack of ${name} wrote no tarball`);
    const untar = Bun.spawnSync(["tar", "xzf", join(work, tarball), "-C", work]);
    if (untar.exitCode !== 0) throw new Error(`untar of ${name} failed`);
    const pkgDir = join(work, "package");
    const manifest = JSON.parse(await readFile(join(pkgDir, "package.json"), "utf8"));
    Object.assign(manifest, manifest.publishConfig);
    delete manifest.publishConfig;
    await writeFile(join(pkgDir, "package.json"), JSON.stringify(manifest, null, 2));
    const { messages } = await publint({ pkgDir, level: "suggestion", strict: true });
    for (const message of messages) {
      failed = true;
      console.error(
        `publint ${name}: ${message.type}: ${formatMessage(message, manifest) ?? message.code}`,
      );
    }
    const missing = await missingCssRefs(pkgDir);
    for (const ref of missing) {
      failed = true;
      console.error(`publint ${name}: error: the packed CSS points at a file left out: ${ref}`);
    }
    if (messages.length === 0 && missing.length === 0) console.log(`publint ${name}: ok`);
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}
process.exit(failed ? 1 : 0);
