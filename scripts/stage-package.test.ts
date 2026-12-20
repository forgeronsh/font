import { describe, expect, it } from "vitest";
import { stageManifest } from "./stage-package.ts";

const manifest = {
  name: "@forgeron/font",
  version: "0.0.0",
  private: true,
  exports: { ".": "./src/index.ts" },
  publishConfig: {
    exports: { ".": { types: "./dist/index.d.ts", default: "./dist/index.js" } },
    access: "public",
  },
  devDependencies: { "@font/tsconfig": "workspace:*" },
};

describe("stageManifest", () => {
  it("writes the version and the published exports, and drops what npm must not see", () => {
    const out = stageManifest(manifest, "1.2.3");
    expect(out.version).toBe("1.2.3");
    expect(out.exports).toEqual(manifest.publishConfig.exports);
    expect(out.private).toBeUndefined();
    expect(out.devDependencies).toBeUndefined();
    expect(out.publishConfig).toEqual({ access: "public" });
  });

  it("refuses a version that is not X.Y.Z", () => {
    expect(() => stageManifest(manifest, "v1.2.3")).toThrow("X.Y.Z");
  });
});
