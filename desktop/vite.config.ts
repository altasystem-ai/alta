// Alta OS's page: React + Vite + TypeScript. The UI library is taken from its source in this repository
// (`@altasystem/ui` and `@altasystem/ui-core` are aliases to packages/ui(-core)/src), and `@alta/*` reaches the
// repository's own files (the core's evaluator, the demo's content). `vite build` writes ui-dist/, which the server
// serves at `/` (server/lib/paths.mjs).
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ALTA = join(HERE, "..");

export default defineConfig({
  root: HERE,
  plugins: [react()],
  base: "./",
  resolve: {
    alias: [
      { find: /^@altasystem\/ui-core\/testing$/, replacement: join(ALTA, "packages/ui-core/src/testing/fake-client.ts") },
      { find: /^@altasystem\/ui-core$/, replacement: join(ALTA, "packages/ui-core/src/index.ts") },
      { find: /^@altasystem\/ui\/register$/, replacement: join(ALTA, "packages/ui/src/register.ts") },
      { find: /^@altasystem\/ui\/styles\.css$/, replacement: join(ALTA, "packages/ui/styles/index.css") },
      { find: /^@altasystem\/ui\/themes\/(.*)$/, replacement: join(ALTA, "packages/ui/styles/themes/$1") },
      { find: /^@altasystem\/ui$/, replacement: join(ALTA, "packages/ui/src/index.ts") },
      { find: /^@alta\/(.*)$/, replacement: join(ALTA, "$1") },
    ],
  },
  build: { outDir: join(HERE, "ui-dist"), emptyOutDir: true, assetsInlineLimit: 0, chunkSizeWarningLimit: 2000 },
  server: { host: "127.0.0.1", port: Number(process.env.ALTA_DESKTOP_PORT ?? 8873), strictPort: true, fs: { allow: [ALTA] } },
  test: { name: "desktop", root: HERE, include: ["tests/**/*.test.ts"], environment: "node" },
});
