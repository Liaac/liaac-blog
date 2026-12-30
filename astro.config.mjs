import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwind from "@tailwindcss/vite";
import { site } from "./src/site";
import { articleMarkdown, externalContent } from "./src/content-integration";
import { searchIndex } from "./src/search-index";
import { verifyBuild } from "./src/verify-build";

export default defineConfig({
  site: site.url,
  output: "static",
  integrations: [
    react(),
    externalContent,
    searchIndex,
    sitemap({ filter: url => new URL(url).pathname !== "/search/" }),
    verifyBuild,
  ],
  vite: { plugins: [tailwind()] },
  markdown: { processor: articleMarkdown, shikiConfig: { theme: "github-dark" } },
});
