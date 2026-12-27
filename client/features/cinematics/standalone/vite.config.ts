// Build of the standalone scene player: a folder (index.html and its assets, relative paths, no network) that plays
// alta.cinematics/0.1 files without the game. Output: dist/cinematics/ (served with Alta World's page at /apps/alta.world/cinematics/,
// copied as is into the site's waiting room). The game's own build empties dist/, so build this one after it:
//   npx vite build && npx vite build --config client/features/cinematics/standalone/vite.config.ts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const here = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  root: here,
  base: "./",
  // Relative to root: the repository's dist/cinematics.
  build: { outDir: "../../../../dist/cinematics", emptyOutDir: true, target: "es2022" },
  server: { fs: { allow: ["../../../.."] } },
});
