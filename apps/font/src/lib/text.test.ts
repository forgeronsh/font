import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Forgeron Text is Geist 1.900 under a name of our own: the outlines, the metrics, the features and
// the axis are Geist's byte for byte, only the `name`, `head` and `OS/2` tables change.
const dir = fileURLToPath(new URL("../../../../packages/font/fonts/", import.meta.url));
const ttf = new Uint8Array(readFileSync(`${dir}ForgeronText[wght].ttf`));
const woff2 = new Uint8Array(readFileSync(`${dir}ForgeronText[wght].woff2`));

const view = new DataView(ttf.buffer, ttf.byteOffset, ttf.byteLength);
const tables = new Map<string, { offset: number; length: number }>();
for (let i = 0; i < view.getUint16(4); i++) {
  const at = 12 + i * 16;
  tables.set(String.fromCharCode(...ttf.subarray(at, at + 4)), {
    offset: view.getUint32(at + 8),
    length: view.getUint32(at + 12),
  });
}
const table = (tag: string) => {
  const t = tables.get(tag);
  if (!t) throw new Error(`no ${tag} table`);
  return ttf.subarray(t.offset, t.offset + t.length);
};
const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

/** The Windows English records of the `name` table, by name id. */
function names(): Map<number, string[]> {
  const t = tables.get("name");
  if (!t) throw new Error("no name table");
  const count = view.getUint16(t.offset + 2);
  const strings = t.offset + view.getUint16(t.offset + 4);
  const out = new Map<number, string[]>();
  for (let n = 0; n < count; n++) {
    const rec = t.offset + 6 + n * 12;
    if (view.getUint16(rec) !== 3) continue;
    const start = strings + view.getUint16(rec + 10);
    let text = "";
    for (let j = 0; j < view.getUint16(rec + 8); j += 2)
      text += String.fromCharCode(view.getUint16(start + j));
    const id = view.getUint16(rec + 6);
    out.set(id, [...(out.get(id) ?? []), text]);
  }
  return out;
}

describe("Forgeron Text", () => {
  it("is a variable TrueType font, and its WOFF2", () => {
    expect(view.getUint32(0)).toBe(0x00010000);
    expect(tables.has("fvar")).toBe(true);
    const fvar = table("fvar");
    const axes = new DataView(fvar.buffer, fvar.byteOffset, fvar.byteLength);
    const first = axes.getUint16(4);
    expect(String.fromCharCode(...fvar.subarray(first, first + 4))).toBe("wght");
    expect([axes.getInt32(first + 4), axes.getInt32(first + 8), axes.getInt32(first + 12)]).toEqual(
      [100 << 16, 400 << 16, 900 << 16],
    );
    expect(String.fromCharCode(...woff2.subarray(0, 4))).toBe("wOF2");
    expect(woff2.length).toBeLessThan(ttf.length);
  });

  it("is named Forgeron Text and says Geist nowhere but in the copyright and the description", () => {
    const all = names();
    expect(all.get(1)).toEqual(["Forgeron Text"]);
    expect(all.get(4)).toEqual(["Forgeron Text Regular"]);
    expect(all.get(5)).toEqual(["Version 0.1.0"]);
    expect(all.get(6)).toEqual(["ForgeronText-Regular"]);
    expect(all.get(25)).toEqual(["ForgeronText"]);
    const flagged: string[] = [];
    for (const [id, records] of all)
      for (const text of records)
        if (/geist/i.test(text) && id !== 0 && id !== 10) flagged.push(`${id}: ${text}`);
    expect(flagged).toEqual([]);
    // The named instances: ForgeronText-Thin … ForgeronText-Black.
    expect([...all.values()].flat().filter((t) => t.startsWith("ForgeronText-"))).toHaveLength(10);
  });

  it("keeps the original copyright notice and adds ours", () => {
    const [copyright] = names().get(0) ?? [];
    expect(copyright).toContain(
      "Copyright 2024 The Geist Project Authors (https://github.com/vercel/geist-font)",
    );
    expect(copyright).toContain(
      "Forgeron Text is a modified version of Geist, renamed by Forgeron.",
    );
    expect(names().get(10)).toEqual([
      "Forgeron Text is a modified version of Geist, renamed by Forgeron.",
    ]);
  });

  it("keeps Geist's outlines, variations, metrics and features byte for byte", () => {
    // SHA-256 of the tables of Geist-Variable.ttf in the npm package geist@1.10.0.
    expect(sha256(table("glyf"))).toBe(
      "e4007fb705884ddc886983840e7a7475098bebcf270cb22d07e78ab593cd9a2d",
    );
    expect(sha256(table("gvar"))).toBe(
      "553cdbd662a08947c71b763200a4e1900e7a7f14a0ff67a24af6de4c7a7985c2",
    );
    expect(sha256(table("GSUB"))).toBe(
      "fc4285ef8c81824adbd1bb9a51577df1d2d19eb4dc5ddaa6c7a68601e443414a",
    );
    expect(sha256(table("GPOS"))).toBe(
      "efac249ca0dcf58c951fd68e8a8a3a0c24b94928926c6107efd7edf59162d809",
    );
  });
});
