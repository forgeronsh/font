import type { APIRoute, GetStaticPaths } from "astro";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadSpecimen, packageFontsDir } from "../../lib/specimen";

const TYPES: Record<string, string> = {
  otf: "font/otf",
  ttf: "font/ttf",
  woff2: "font/woff2",
};

const files = () => {
  const { specimen } = loadSpecimen();
  return [...specimen.files, ...specimen.mono.files, ...specimen.text.files].map((f) => f.name);
};

/** The font files under `/fonts/`, read from `@forgeron/font`: the site keeps no copy of them. */
export const getStaticPaths: GetStaticPaths = () => files().map((file) => ({ params: { file } }));

export const GET: APIRoute = ({ params }) => {
  const file = String(params.file);
  const type = TYPES[file.split(".").pop() ?? ""] ?? "application/octet-stream";
  return new Response(new Uint8Array(readFileSync(join(packageFontsDir(), file))), {
    headers: { "Content-Type": type },
  });
};
