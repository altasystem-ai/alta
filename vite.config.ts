import { defineConfig } from "vite";

export default defineConfig({
  root: "client",
  base: "./",
  // Fonts are files, never inlined: the page allows fonts from itself only (CSP font-src 'self').
  build: { outDir: "../dist", emptyOutDir: true, target: "es2022", assetsInlineLimit: (file: string) => (/\.(woff2?|ttf)$/.test(file) ? false : undefined) },
  server: { host: "127.0.0.1", port: 5173, fs: { allow: [".."] } },
  // A test's budget covers the waits of the helpers it calls: startServer waits up to 5 s for the server, the until()
  // helpers 6 to 8 s, so vitest's 5 s default failed a slow start on a busy runner while the server was on time.
  // Two projects: the repository's tests, and those of Alta OS's page (desktop/, its own aliases and config).
  test: {
    root: ".",
    projects: [
      { extends: true, test: { name: "alta", include: ["tests/**/*.test.ts"], testTimeout: 20_000, hookTimeout: 30_000 } },
      "desktop/vite.config.ts",
    ],
  },
} as any);
