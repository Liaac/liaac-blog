import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwind from "@tailwindcss/vite";
import { articleMarkdown, externalContent } from "./src/content-integration";
import { searchIndex } from "./src/search-index";

export default defineConfig({
  output: "static",
  integrations: [react(), externalContent, searchIndex],
  vite: { plugins: [tailwind()] },
  markdown: { processor: articleMarkdown, shikiConfig: { theme: "github-dark" } },
});
