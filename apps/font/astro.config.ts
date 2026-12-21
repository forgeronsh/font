import react from "@astrojs/react";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://font.forgeron.sh",
  server: { port: 5180 },
  integrations: [react()],
  // The playground is gone: the home page is the specimen.
  redirects: { "/playground": "/#pixel" },
  // @forgeron/icons ships as TypeScript sources: Vite compiles it.
  vite: {
    ssr: { noExternal: ["@forgeron/icons", "@forgeron/ui", "@forgeron/shaders", "@forgeron/font"] },
  },
});
