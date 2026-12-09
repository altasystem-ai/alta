#!/usr/bin/env node
// Builds every space of the documentation (SPACES in sites.mjs) with VitePress, then assembles them into one site:
// the global space at the root of docs-site/.vitepress/dist, each product space under its base (/world/, /company/).
// That one folder is what Cloudflare Pages publishes (docs-site/wrangler.toml) and what `npm run docs:preview` serves.
// Pages reads _headers and _redirects at the root only: a product space's own lines (written with its base) are added
// to the root files, with the long cache of its assets. `node docs-site/scripts/build.mjs --assemble-only` assembles
// the spaces already built. `npm run docs:build` runs it after checking that every generated page is fresh. Then it
// checks every internal link and anchor of the one site, a link to another space included (links.mjs).
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT } from "./lib.mjs";
import { deadLinks } from "./links.mjs";
import { PRODUCTS, SPACES } from "./sites.mjs";

const distOf = s => join(ROOT, s.dir, ".vitepress/dist");
/** The assembled site: the global space's own output, with the product spaces copied in. */
export const OUT = distOf(SPACES.find(s => s.base === "/"));

/** Copies each product space's built folder (`dists[id]`) under its base in `out`, and moves its _headers and
 *  _redirects lines to the root files. Returns the paths it wrote, relative to `out`. */
export function assemble(out, dists) {
  const written = [];
  for (const s of PRODUCTS) {
    const from = dists[s.id];
    if (!existsSync(join(from, "index.html"))) throw new Error(`${s.dir} is not built (no ${join(from, "index.html")})`);
    const to = join(out, s.base);
    rmSync(to, { recursive: true, force: true });
    cpSync(from, to, { recursive: true });
    written.push(s.base);
    for (const name of ["_redirects", "_headers"]) {
      const own = existsSync(join(to, name)) ? readFileSync(join(to, name), "utf8") : "";
      rmSync(join(to, name), { force: true });
      const lines = name === "_headers" ? `${own.trim() ? `${own.trim()}\n` : ""}${s.base}assets/*\n  Cache-Control: public, max-age=31536000, immutable\n` : own;
      if (!lines.trim()) continue;
      const root = existsSync(join(out, name)) ? readFileSync(join(out, name), "utf8") : "";
      writeFileSync(join(out, name), `${root.replace(/\n*$/, "\n")}\n# ${s.title} (${s.base}), from ${s.dir}/\n${lines.replace(/\n*$/, "\n")}`);
    }
  }
  return written;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (!process.argv.includes("--assemble-only")) {
    // The global space first: its build empties the folder the others are copied into.
    for (const s of SPACES) execFileSync(process.execPath, [join(ROOT, "node_modules/vitepress/bin/vitepress.js"), "build", s.dir], { cwd: ROOT, stdio: "inherit" });
  }
  const done = assemble(OUT, Object.fromEntries(PRODUCTS.map(s => [s.id, distOf(s)])));
  console.log(`docs: one site in ${OUT.slice(ROOT.length + 1)}: / and ${done.join(", ")}`);
  // Every internal link and anchor of the assembled site, across its spaces (links.mjs).
  const { checked, dead } = deadLinks(OUT);
  if (dead.length) { console.error(`docs: ${dead.length} dead internal links or anchors:\n  ${dead.join("\n  ")}`); process.exit(1); }
  console.log(`docs: ${checked} internal links and anchors resolve, across the spaces`);
}
