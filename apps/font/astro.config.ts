import react from "@astrojs/react";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://font.forgeron.sh",
  server: { port: 5180 },
  integrations: [react()],
  // The playground moved onto the home page, under "Tester".
  redirects: { "/playground": "/#tester" },
  // @forgeron/icons ships as TypeScript sources: Vite compiles it.
  vite: {
    ssr: { noExternal: ["@forgeron/icons", "@forgeron/ui", "@forgeron/shaders", "@forgeron/font"] },
  },
});
