#!/usr/bin/env node
// The links of the documentation, across its spaces. A space's own build checks its links to its own pages and
// anchors (VitePress, then tests/docs-site.test.ts and tests/docs-spaces.test.ts on the built HTML). A link to another
// space is built in a different VitePress run, so its #anchor is checked here against the target page's source: the
// anchors that page publishes are read from its Markdown (the ids of its headings, written or slugified the way
// VitePress does, the ids of its raw HTML, its <Step> and <FieldTable> components).
// `deadLinks(dir)` checks a whole assembled site (docs-site/.vitepress/dist, every space under its base) on its
// built HTML: `npm run docs:build` runs it after assembling and fails on a dead link or anchor, cross-space included.
// Usage: node docs-site/scripts/links.mjs [dir]
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, SITE, sourceOf, walk } from "./lib.mjs";
import { SPACES, spaceById } from "./sites.mjs";

/** The anchor VitePress gives a heading's text (its default slugify). */
export const slugify = s => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[\u0000-\u001f]/g, "")
  .replace(/[\s~`!@#$%^&*()\-_+=[\]{}|\\;:"'“”‘’<>,.?/]+/g, "-").replace(/-{2,}/g, "-").replace(/^-+|-+$/g, "").replace(/^(\d)/, "_$1").toLowerCase();

/** The text of a heading as VitePress reads it for its slug: no raw HTML, no link targets, no emphasis marks. */
const headingText = s => s.replace(/<[^>]+>/g, "").replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/`([^`]*)`/g, "$1")
  .replace(/(\*\*|__|\*|_)(\S[^*_]*?)\1/g, "$2").trim();

const fieldsOf = schema => {
  const f = join(SITE, ".generated/fields", `${schema}.json`);
  return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")).objects : [];
};

/** Every anchor a page publishes, read from its Markdown source. */
export function anchorsOfMarkdown(md) {
  const out = new Set();
  const seen = new Map();
  const prose = md.replace(/^(```+|~~~+)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, "");
  for (const [, raw] of prose.matchAll(/^#{1,6}\s+(.+?)\s*#*\s*$/gm)) {
    const explicit = /\{#([\w-]+)\}\s*$/.exec(raw);
    if (explicit) { out.add(explicit[1]); continue; }
    const base = slugify(headingText(raw));
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    out.add(n ? `${base}-${n}` : base);
  }
  for (const [, id] of prose.matchAll(/\{#([\w-]+)\}/g)) out.add(id);
  for (const [, id] of prose.matchAll(/\sid="([^"{}]+)"/g)) out.add(id);
  for (const [tag] of prose.matchAll(/<Step\b[^>]*>/g)) {
    const id = /\sid="([^"]+)"/.exec(tag)?.[1];
    const title = /\stitle="([^"]+)"/.exec(tag)?.[1];
    if (id || title) out.add(id ?? title.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
  }
  for (const [tag] of prose.matchAll(/<FieldTable\b[^>]*>/g)) {
    const schema = /\sschema="([^"]+)"/.exec(tag)?.[1];
    const object = /\sobject="([^"]+)"/.exec(tag)?.[1];
    for (const o of fieldsOf(schema).filter(o => !object || o.object === object)) for (const a of [o.anchor, ...o.fields.map(x => x.anchor)]) if (a) out.add(a);
  }
  return out;
}

/** Whether a path of the site (`/world/reference/errors`, with or without its #anchor) leads to a page, and to its
 *  anchor, read from the sources. Returns undefined when it does, else what is missing. */
export function unresolved(path) {
  const [p, hash] = path.split("#");
  const src = sourceOf(p);
  if (!src) return "no page";
  if (!hash) return undefined;
  const md = readFileSync(join(ROOT, spaceById(src.space).dir, src.file), "utf8");
  return anchorsOfMarkdown(md).has(decodeURIComponent(hash)) ? undefined : "no anchor";
}

/** The dead internal links and anchors of an assembled site (every space under its base), on its built HTML. */
export function deadLinks(dir) {
  const html = {};
  for (const f of walk(dir, n => n.endsWith(".html"))) html[f] = readFileSync(join(dir, f), "utf8");
  const splats = [];
  const redirects = join(dir, "_redirects");
  if (existsSync(redirects)) for (const m of readFileSync(redirects, "utf8").matchAll(/^(\/\S*?)(\*?)\s+(\/\S*?)(:splat)?\s+30[12]$/gm)) splats.push(m);
  const redirected = path => {
    for (const [, from, star, to, splat] of splats) {
      if (star && splat && path.startsWith(from)) return to + path.slice(from.length);
      if (!star && (path === from || path === `${from}.html`)) return to;
    }
    return path;
  };
  const target = path => {
    const p = decodeURI(path).replace(/^\//, "");
    return [p, `${p}.html`, `${p.replace(/\/$/, "")}/index.html`, p === "" ? "index.html" : ""].find(c => c && !c.endsWith("/") && existsSync(join(dir, c)));
  };
  const ids = new Map();
  const idsOf = f => { if (!ids.has(f)) ids.set(f, new Set([...readFileSync(join(dir, f), "utf8").matchAll(/\sid="([^"]+)"/g)].map(m => m[1]))); return ids.get(f); };
  const dead = [];
  let checked = 0;
  for (const [file, text] of Object.entries(html)) {
    for (const [, raw] of text.matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)) {
      const href = raw.replace(/&amp;/g, "&");
      if (/^(https?:|mailto:|data:|tel:|javascript:)/.test(href) || href.startsWith("//")) continue;
      const [path, hash] = href.split("#");
      const abs = path === "" ? `/${file}` : path.startsWith("/") ? path : `/${join(dirname(file), path)}`;
      checked++;
      const t = target(redirected(abs.replace(/\.html$/, "")));
      if (!t) { dead.push(`/${file} -> ${href}`); continue; }
      if (hash && t.endsWith(".html") && !idsOf(t).has(decodeURIComponent(hash))) dead.push(`/${file} -> ${href} (no anchor)`);
    }
  }
  return { checked, dead: [...new Set(dead)] };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const dir = process.argv[2] ?? join(ROOT, SPACES[0].dir, ".vitepress/dist");
  if (!existsSync(dir) || !readdirSync(dir).length) { console.error(`links: ${dir} is not built`); process.exit(1); }
  const { checked, dead } = deadLinks(dir);
  if (dead.length) { console.error(`links: ${dead.length} dead internal links or anchors:\n  ${dead.join("\n  ")}`); process.exit(1); }
  console.log(`links: ${checked} internal links and anchors resolve`);
}
