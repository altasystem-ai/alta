// Shared helpers of the docs site generators. Pure functions on strings, plus a few file readers.
// Every code block of a page is drawn from a file of examples/ (drawExamples), never copied; generated pages come
// from docs/standards/, core/** and the SDK.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DOCS_URL, linkTarget, repointMoved, spaceOfPath, specHref, WORLD_PATH } from "./sites.mjs";
import { layerOf } from "../../scripts/layers.mjs";

/** The page of the core API of a file of core/ (`core/charts/plan.ts`), from the space that links to it: a file of the
 *  apps layer (scripts/layers.mjs) is documented in the World space, the others in the global space. */
export function apiHref(path, site = "docs") {
  const slug = path.replace(/^core\//, "").replace(/\.ts$/, "").replace(/\//g, "-");
  if (layerOf(path) === "apps") return site === "world" ? `/reference/core-api/${slug}` : `${WORLD_PATH}/reference/core-api/${slug}`;
  return `${site === "world" ? DOCS_URL : ""}/reference/advanced/core-api/${slug}`;
}

/** Writes generated files (relative to `site`, docs-site/ by default), or with `check` compares them and exits 1 on a
 *  difference. A page of the global space that links to a page now in the World space links to its path there. */
export function writeOrCheck(given, check, name, site = SITE) {
  const files = site === SITE ? Object.fromEntries(Object.entries(given).map(([f, s]) => [f, f.endsWith(".md") ? repointMoved(s) : s])) : given;
  const stale = Object.entries(files).filter(([f, s]) => !existsSync(join(site, f)) || readFileSync(join(site, f), "utf8") !== s).map(([f]) => f);
  if (check) {
    if (stale.length) { console.error(`${name}: out of date (run npm run docs:gen):\n  ${stale.join("\n  ")}`); process.exit(1); }
    console.log(`${name}: up to date (${Object.keys(files).length} files)`);
    return;
  }
  for (const [f, s] of Object.entries(files)) { mkdirSync(dirname(join(site, f)), { recursive: true }); writeFileSync(join(site, f), s); }
  console.log(`${name}: wrote ${Object.keys(files).length} files`);
}

export const SITE = join(dirname(fileURLToPath(import.meta.url)), "..");
export const ROOT = join(SITE, "..");
/** The World space (quests, worlds, the game's formats): a site that reuses this one's theme and scripts. */
export const WORLD_SITE = join(ROOT, "docs-world");

/** The source page of a path of the documentation (`/world/guides/`, `/fr/start/quickstart`, `/company/`): its space
 *  and its file relative to the space's folder, or undefined when no page is there. */
export function sourceOf(path) {
  const space = spaceOfPath(path);
  const p = decodeURI(path.split(/[?#]/)[0]).slice(space.base.length).replace(/\.(html|md)$/, "");
  for (const rel of p === "" || p.endsWith("/") ? [`${p}index.md`] : [`${p}.md`, `${p}/index.md`])
    if (existsSync(join(ROOT, space.dir, rel))) return { space: space.id, file: rel };
  return undefined;
}
export const REPO = "https://github.com/altasystem-ai/alta";
export const LOCALES = [
  { prefix: "", lang: "en" },
  { prefix: "fr/", lang: "fr" },
];

export const read = (p, root = ROOT) => readFileSync(join(root, p), "utf8");
export const json = (p, root = ROOT) => JSON.parse(read(p, root));
export const exists = (p, root = ROOT) => existsSync(join(root, p));

/** Files of a folder, sorted, recursive, relative to it. */
export function walk(dir, test = () => true, base = dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).sort().flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p, test, base) : test(f) ? [p.slice(base.length + 1)] : [];
  });
}

/** RFC 6901 pointer, "" or "/" is the whole document. */
export function pointer(doc, ptr) {
  return ptr.split("/").filter(Boolean).map(s => s.replace(/~1/g, "/").replace(/~0/g, "~"))
    .reduce((x, k) => (x === undefined || x === null ? undefined : x[k]), doc);
}

/** JSON written the way the guides write it: a value that fits on one line stays on one line. */
const flatJson = v => v === null || typeof v !== "object" ? JSON.stringify(v)
  : Array.isArray(v) ? `[${v.map(flatJson).join(", ")}]`
  : Object.keys(v).length ? `{ ${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${flatJson(x)}`).join(", ")} }` : "{}";

/** JSON written the way the guides write it: a value that fits on one line stays on one line. */
export function formatJson(v, indent = "", width = 78) {
  const flat = flatJson(v);
  if (v === null || typeof v !== "object" || indent.length + flat.length <= width) return flat;
  const inner = indent + "  ";
  if (Array.isArray(v)) return `[\n${v.map(x => inner + formatJson(x, inner, width)).join(",\n")}\n${indent}]`;
  return `{\n${Object.entries(v).map(([k, x]) => `${inner}${JSON.stringify(k)}: ${formatJson(x, inner, width - k.length - 4)}`).join(",\n")}\n${indent}}`;
}

/** Splits markdown into fenced code blocks and prose, so that rewrites never touch code. */
export function segments(md) {
  const out = [];
  const re = /^(```+|~~~+)([^\n]*)\n([\s\S]*?)^\1[ \t]*$/gm;
  let at = 0;
  for (const m of md.matchAll(re)) {
    if (m.index > at) out.push({ prose: md.slice(at, m.index) });
    out.push({ fence: m[1], lang: m[2].trim(), body: m[3], raw: m[0] });
    at = m.index + m[0].length;
  }
  if (at < md.length) out.push({ prose: md.slice(at) });
  return out;
}

export const MARKER = /<!-- example: ((?:examples|docs-site\/\.generated)\/[^#\s]+)(#\S*)? -->\s*$/;
/** Languages that show a shape rather than a file (a skeleton with "…"): they need no example marker. */
export const SHAPE_LANGS = new Set(["text"]);

/**
 * Every code block of a guide is drawn from a file of examples/: the block must follow a marker
 * `<!-- example: examples/<file>#<pointer> -->`, and the site prints the value read from that file, never the text the
 * guide carries. Returns the new markdown and the list of blocks it drew (for the tests).
 */
export function drawExamples(md, { root = ROOT, source = "guide", strict = true } = {}) {
  const segs = segments(md);
  const drawn = [];
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (!("fence" in s) || SHAPE_LANGS.has(s.lang)) continue;
    const prev = segs[i - 1]?.prose ?? "";
    const m = prev.trimEnd().split("\n").pop()?.match(MARKER);
    if (!m && !strict) continue;
    if (!m) throw new Error(`${source}: a \`\`\`${s.lang} block is not drawn from examples/ (put <!-- example: examples/…#/pointer --> just before it)`);
    const [, path, hash = "#"] = m;
    if (!existsSync(join(root, path))) throw new Error(`${source}: ${path} does not exist`);
    const isJson = /\.json$/.test(path);
    const whole = read(path, root);
    let body;
    // A generated file drawn whole (an output of the CLI, a file it wrote) is shown byte for byte, as the reader gets it.
    if (isJson && !(hash === "#" && path.startsWith("docs-site/.generated/"))) {
      const v = pointer(JSON.parse(whole), hash.slice(1));
      if (v === undefined) throw new Error(`${source}: ${path}${hash} points at nothing`);
      body = formatJson(v);
    } else {
      if (hash !== "#") throw new Error(`${source}: ${path}${hash}: a pointer needs a JSON file`);
      body = whole.replace(/\n$/, "");
    }
    const lang = s.lang || (isJson ? "json" : "");
    const ref = `${path}${hash === "#" ? "" : hash}`;
    drawn.push({ path, pointer: hash, lang, body });
    const link = path.startsWith("examples/") ? `\n<p class="example-source"><a href="${REPO}/blob/main/${path}">${escapeHtml(ref)}</a></p>\n` : "";
    s.raw = `${s.fence}${lang}\n${body}\n${s.fence}\n${link}`;
  }
  return { md: segs.map(s => s.prose ?? s.raw).join(""), drawn };
}

export const escapeHtml = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Rewrites the prose of a repo page for the site: `path` mentions of a standard, a guide or a core file become links
 * to their page; other repo files link to the source on GitHub. Code blocks are left alone.
 */
/** Standard pages kept as specifications under Advanced (the work notes, GAPS and the index, stay in the repository). */
export const SPEC = name => !["README", "GAPS"].includes(name);

export function linkPaths(md, { prefix = "", root = ROOT, site = "docs" } = {}) {
  const pageOf = p => {
    let m;
    if ((m = p.match(/^docs\/standards\/([\w.-]+)\.md$/)) && exists(p, root) && SPEC(m[1])) return specHref(m[1], site);
    if (/^core\/[\w-]+\/[\w-]+\.ts$/.test(p) && exists(p, root)) return apiHref(p, site);
    if (/^(core|server|client|tests|examples|universes|content|scripts|docs)\/[\w./-]*[\w/]$/.test(p) && exists(p, root)) return `${REPO}/${statSync(join(root, p)).isDirectory() ? "tree" : "blob"}/main/${p.replace(/\/$/, "")}`;
    return null;
  };
  return segments(md).map(s => {
    if (!("prose" in s)) return s.raw;
    // Inline code spans that are exactly a repo path, not already inside a link.
    return s.prose.replace(/(\[)?`([A-Za-z0-9_./-]+)`(\])?/g, (all, open, p, close) => {
      if (open || close) return all;
      const href = pageOf(p);
      return href ? `[\`${p}\`](${href})` : all;
    });
  }).join("");
}

/** Relative links between pages of one repo folder: `x.md` -> `x` (or its path or address in another space, see specHref),
 *  `README.md` -> the specifications' index (on the Alta OS docs). */
export function relinkMd(md, { site = "docs" } = {}) {
  const page = (f, h) => {
    // A heading that starts with a digit ("## 15. The install plan") has the anchor `#_15-…` on the site (VitePress
    // prefixes it), `#15-…` on GitHub, where the standard is written.
    h = h.replace(/^#(\d)/, "#_$1");
    if (f === "README") return site === "world" ? `${DOCS_URL}/reference/advanced/specs/${h}` : `./${h}`;
    if (!SPEC(f)) return `${REPO}/blob/main/docs/standards/${f}.md${h}`;
    const href = specHref(f, site, h);
    // A page of this folder in the same space: relative; a page of another space: its path or address as it is.
    return href.startsWith("/") && linkTarget(site, href)?.space === site ? href.replace(/^.*\//, "") : href;
  };
  return segments(md).map(s => ("prose" in s)
    ? s.prose.replace(/\]\((?!https?:|\/|#)([\w.-]+)\.md(#[\w-]*)?\)/g, (_, f, h = "") => `](${page(f, h)})`)
    : s.raw).join("");
}

export const firstHeading = md => md.match(/^# (.+)$/m)?.[1].trim() ?? "";

/** A page without a description in its front matter gets its lead (the first paragraph under its title), for search
 *  engines, link previews and the index an agent reads (llms.txt): the generated reference pages say their outcome
 *  there. The site (.vitepress/shared.ts), llms.mjs and the audit all read it from here. */
export function descriptionFromLead(src) {
  const body = src.replace(/^---\n[\s\S]*?\n---\n/, "").split(/^# .*$/m)[1] ?? "";
  const lead = body.split(/\n\s*\n/).map(p => p.trim()).find(p => p && !/^(<|```|\||#|- |!\[)/.test(p));
  if (!lead) return undefined;
  const text = lead.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[`*]/g, "").replace(/\s+/g, " ").trim();
  return text.length > 220 ? `${text.slice(0, 217).replace(/\s+\S*$/, "")}…` : text;
}

/** The longest description a page writes in its front matter: what a search result and a link preview show whole. */
export const DESC_MAX = 160;

/** A description a generator writes, never longer than DESC_MAX: the text whole when it fits, else cut at the end of a
 *  clause (the last sentence that fits, else the last `;`, then `,`, then `:`), never inside brackets and never
 *  before `least` characters. The page's lead keeps the whole text. */
export function shortDescription(whole, least = 40) {
  if (whole.length <= DESC_MAX) return whole;
  const closed = t => (t.match(/\(/g) ?? []).length === (t.match(/\)/g) ?? []).length;
  for (const sep of [". ", "; ", ", ", ": "]) {
    for (let at = whole.lastIndexOf(sep, DESC_MAX - 2); at > least; at = whole.lastIndexOf(sep, at - 1))
      if (closed(whole.slice(0, at))) return `${whole.slice(0, at).trimEnd()}.`;
  }
  return `${whole.slice(0, DESC_MAX - 1).replace(/\s+\S*$/, "")}…`;
}

/** The `description` of a page's front matter (quotes and escapes read), or undefined when it has none. */
export function frontDescription(md) {
  const raw = /^description:[ \t]*(.*)$/m.exec(/^---\n([\s\S]*?)\n---/.exec(md)?.[1] ?? "")?.[1].trim();
  if (!raw) return undefined;
  if (/^".*"$/.test(raw)) { try { return JSON.parse(raw); } catch { return raw.slice(1, -1); } }
  return /^'.*'$/.test(raw) ? raw.slice(1, -1).replace(/''/g, "'") : raw;
}

// The French register. A space whose `tone` is "neutral" (sites.mjs) addresses nobody: no "tu", no "vous".
/** "tu" and its forms (tu, toi, ton, ta, tes, te, t'), as words of a French text. */
export const TU = /(?<![\p{L}\p{N}_])(?:(?:tu|toi|ton|ta|tes|te)(?![\p{L}\p{N}_])|t['’](?=\p{L}))/iu;
/** "vous" and its forms (vous, votre, vos, vôtre), as words of a French text ("un rendez-vous" is a noun). */
export const VOUS = /(?<![\p{L}\p{N}_])(?<!rendez-)(?:vous|votre|vos|vôtres?)(?![\p{L}\p{N}_])/iu;
const SECOND_PERSON = new RegExp(`${TU.source}|${VOUS.source}`, "giu");
/** The pages that quote those words on purpose: the generated errors pages (a rule's text names them). */
export const REGISTER_SKIP = /(^|\/)reference\/errors\.md$/;
/** What a reader sees of one line of a page: no inline code, no link target, no address, no tag; the words of a
 *  component's attributes stay (a step's title, a next step's title and text), a word quoted alone is a mention. */
const seenText = line => line
  .replace(/<!--.*?-->/g, " ").replace(/`[^`\n]*`/g, " ").replace(/\]\([^)]*\)/g, "]").replace(/https?:\/\/\S+/g, " ")
  .replace(/(?:^|[\s{,(<])(?:link|kind|href|src|id|class|cmd|schema|object|only|type|lang|rel|style|icon|name|for|slot|ref|key)\s*[:=]\s*(?:"[^"]*"|'[^']*')/g, " ")
  .replace(/<\/?[A-Za-z][\w-]*|\/?>/g, " ")
  .replace(/[«“"‘']\s*(?:tu|toi|ton|ta|tes|te|t['’]|vous|votre|vos)\s*[»”"’']/giu, " ");
/** Where a French page addresses its reader: [{ line, word, text }], line numbers from 1. Fenced code is skipped; of the
 *  front matter, the title and the description are read. */
export function secondPerson(md) {
  const hits = [];
  let fence = "", front = false;
  md.split("\n").forEach((raw, i) => {
    if (i === 0 && raw === "---") { front = true; return; }
    if (front) { if (raw === "---") { front = false; return; } if (!/^(title|description|titleTemplate|text|tagline|name|details):/.test(raw.trim())) return; }
    const f = /^\s*(```+|~~~+)/.exec(raw)?.[1];
    if (fence) { if (f && f[0] === fence[0] && f.length >= fence.length && /^\s*(```+|~~~+)\s*$/.test(raw)) fence = ""; return; }
    if (f && !front) { fence = f; return; }
    for (const m of seenText(raw).matchAll(SECOND_PERSON)) hits.push({ line: i + 1, word: m[0], text: raw.trim().slice(0, 120) });
  });
  return hits;
}
/** Every place a French page of a space's folder addresses its reader, as "fr/page.md:12: “ton” …" (the pages of
 *  REGISTER_SKIP left out). */
export function addressed(dir) {
  return walk(join(dir, "fr"), n => n.endsWith(".md")).filter(p => !REGISTER_SKIP.test(p))
    .flatMap(p => secondPerson(readFileSync(join(dir, "fr", p), "utf8")).map(h => `fr/${p}:${h.line}: “${h.word}” ${h.text}`));
}

export const front = obj => `---\n${Object.entries(obj).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join("\n")}\n---\n\n`;
