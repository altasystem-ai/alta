// Shared helpers of the docs site generators. Pure functions on strings, plus a few file readers.
// Every code block of a page is drawn from a file of examples/ (drawExamples), never copied; generated pages come
// from docs/standards/, core/** and the SDK.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** Writes generated files (relative to docs-site/), or with `check` compares them and exits 1 on a difference. */
export function writeOrCheck(files, check, name) {
  const stale = Object.entries(files).filter(([f, s]) => !existsSync(join(SITE, f)) || readFileSync(join(SITE, f), "utf8") !== s).map(([f]) => f);
  if (check) {
    if (stale.length) { console.error(`${name}: out of date (run npm run docs:gen):\n  ${stale.join("\n  ")}`); process.exit(1); }
    console.log(`${name}: up to date (${Object.keys(files).length} files)`);
    return;
  }
  for (const [f, s] of Object.entries(files)) { mkdirSync(dirname(join(SITE, f)), { recursive: true }); writeFileSync(join(SITE, f), s); }
  console.log(`${name}: wrote ${Object.keys(files).length} files`);
}

export const SITE = join(dirname(fileURLToPath(import.meta.url)), "..");
export const ROOT = join(SITE, "..");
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

export function linkPaths(md, { prefix = "", root = ROOT } = {}) {
  const pageOf = p => {
    let m;
    if ((m = p.match(/^docs\/standards\/([\w.-]+)\.md$/)) && exists(p, root) && SPEC(m[1])) return `/reference/advanced/specs/${m[1]}`;
    if ((m = p.match(/^core\/([\w-]+)\/([\w-]+)\.ts$/)) && exists(p, root)) return `/reference/advanced/core-api/${m[1]}-${m[2]}`;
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

/** Relative links between pages of one repo folder: `x.md` -> `x`, `README.md` -> `./`. */
export function relinkMd(md) {
  return segments(md).map(s => ("prose" in s)
    ? s.prose.replace(/\]\((?!https?:|\/|#)([\w.-]+)\.md(#[\w-]*)?\)/g, (_, f, h = "") => `](${f === "README" ? "./" : SPEC(f) ? f : `${REPO}/blob/main/docs/standards/${f}.md`}${h})`)
    : s.raw).join("");
}

export const firstHeading = md => md.match(/^# (.+)$/m)?.[1].trim() ?? "";

export const front = obj => `---\n${Object.entries(obj).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join("\n")}\n---\n\n`;
