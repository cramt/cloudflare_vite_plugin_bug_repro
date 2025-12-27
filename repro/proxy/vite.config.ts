import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
  plugins: [
    cloudflare({
      viteEnvironment: { name: "ssr" },
      auxiliaryWorkers: [
        { configPath: "../backend/wrangler.toml" },
        { configPath: "../backend2/wrangler.toml" },
      ],
    }),
  ],
});
