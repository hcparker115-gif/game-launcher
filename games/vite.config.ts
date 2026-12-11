import { defineConfig } from "vite";
import { resolve } from "node:path";

// One config for every game: GAME=<slug> picks the folder.
// Each game builds to dist/<slug>/ as a self-contained static site with
// relative paths, so it can be served from any folder (or zipped and uploaded).
const game = process.env.GAME ?? "lantern-dive";

export default defineConfig({
  root: resolve(__dirname, game),
  base: "./",
  publicDir: resolve(__dirname, game, "public"),
  resolve: { alias: { "@shared": resolve(__dirname, "shared") } },
  build: {
    outDir: resolve(__dirname, "dist", game),
    emptyOutDir: true,
    assetsInlineLimit: 8192,
    target: "es2020",
  },
  server: { port: 5180 },
});
