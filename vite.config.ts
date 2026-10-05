import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

const isSingleFile = process.env.SINGLE_FILE === "1";

export default defineConfig({
  plugins: isSingleFile ? [react(), viteSingleFile()] : [react()],
  base: "/",
  build: isSingleFile
    ? {
        assetsInlineLimit: 100_000_000,
        cssCodeSplit: false,
        outDir: "dist-single",
      }
    : {},
  server: {
    proxy: {
      "/openai-proxy": {
        target: "https://api.openai.com",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/openai-proxy/, ""),
      },
    },
  },
});

