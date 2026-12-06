// The harness of the UI library: a page that mounts any component in any state from its address, for the Playwright
// project `ui` and for looking at things by eye. Served by Vite on ALTA_UI_PORT (default 8796), never on the game's
// ports. Not published.
//
// Fonts: the themes name their typefaces and never ship them. To look at the `alta` theme with its real fonts, point
// ALTA_UI_FONTS at a folder of .woff2 files (e.g. a local @fontsource copy); the page then loads them from /@fonts/.
import { defineConfig, type Plugin } from "vite";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const fonts = process.env.ALTA_UI_FONTS;
const fontPlugin: Plugin = {
  name: "alta-ui-fonts",
  configureServer(server) {
    server.middlewares.use("/@fonts/", (req, res, next) => {
      const name = (req.url ?? "").replace(/^\//, "").split("?")[0];
      if (name === "list.json") { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(fonts && existsSync(fonts) ? readdirSync(fonts).filter(f => f.endsWith(".woff2")) : [])); return; }
      if (!fonts || !/^[a-z0-9-]+\.woff2$/.test(name) || !existsSync(join(fonts, name))) return next();
      res.setHeader("Content-Type", "font/woff2");
      res.end(readFileSync(join(fonts, name)));
    });
  },
};

export default defineConfig({
  root: import.meta.dirname,
  plugins: [fontPlugin],
  server: { host: "127.0.0.1", port: Number(process.env.ALTA_UI_PORT ?? 8796), strictPort: true, fs: { allow: [join(import.meta.dirname, "..", "..", "..")] } },
  logLevel: "warn",
});
