import { defineConfig } from "vite";

export default defineConfig({
  root: "client",
  base: "./",
  // Fonts are files, never inlined: the page allows fonts from itself only (CSP font-src 'self').
  build: { outDir: "../dist", emptyOutDir: true, target: "es2022", assetsInlineLimit: (file: string) => (/\.(woff2?|ttf)$/.test(file) ? false : undefined) },
  server: { host: "127.0.0.1", port: 5173, fs: { allow: [".."] } },
  test: { root: ".", include: ["tests/**/*.test.ts"] },
} as any);
