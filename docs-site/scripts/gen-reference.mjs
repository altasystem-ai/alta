#!/usr/bin/env node
// The reference pages of the docs sites, generated from docs/standards/*.md and the exports of core/**: the
// specifications and the core API of the global space (the protocol's and the engine's files), and in the World space
// the specifications of the game's formats (WORLD_SPECS, docs-world/reference/specs/) and the core API of the apps
// layer's files (docs-world/reference/core-api/). A file's layer is read from scripts/layers.mjs, the same map
// tests/layers.test.ts checks.
// The output is committed: tests/docs-site.test.ts regenerates it in memory and fails on any difference, so a lot
// that changes a standard or a core type runs `npm run docs:gen` in the same commit.
// Usage: node docs-site/scripts/gen-reference.mjs [--check]
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { firstHeading, front, linkPaths, read, relinkMd, ROOT, SITE, SPEC, walk, WORLD_SITE } from "./lib.mjs";
import { layerOf } from "../../scripts/layers.mjs";
import { DOCS_URL, specHref, WORLD_SPECS } from "./sites.mjs";

const NOTE = {
  en: { std: "Generated from", api: "Generated from the exports of", cites: "Standards that cite this file", none: "No standard page cites this file yet.", exports: "Exports", api_index: "Core API", api_lead: "Every exported type, constant and function of the protocol's and the engine's files of `core/`, with its comment. The code is the reference.", world_lead: "Every exported type, constant and function of Alta World's files of `core/` (quests, the onboarding guide, cinematics, universes, missions, the world model, the layout, World's extension of a chart and its check types), with its comment. The code is the reference. The protocol's and the engine's files are in the [core API of the global space](DOCS/reference/advanced/core-api/).", files: "Files" },
  fr: { std: "Généré depuis", api: "Généré depuis les exports de", cites: "Standards qui citent ce fichier", none: "Aucune page de standard ne cite encore ce fichier.", exports: "Exports", api_index: "API du cœur", api_lead: "Chaque type, constante et fonction exportés de `core/**`, avec son commentaire. Le code fait foi.", files: "Fichiers", lang: "Les standards sont écrits en anglais, comme le code qu'ils décrivent." },
};
const REPO_EDIT = "https://github.com/altasystem-ai/alta/blob/main/";

// ------------------------------------------------------------------------------------------------ core API

/** Comments written just above a node, without their markers. */
function leadingDoc(text, node) {
  const all = ts.getLeadingCommentRanges(text, node.pos) ?? [];
  // Only the comments that touch the node: a blank line ends them (the file header is not the first export's doc).
  const ranges = [];
  let next = node.getStart();
  for (const r of [...all].reverse()) {
    if ((text.slice(r.end, next).match(/\n/g) ?? []).length > 1) break;
    ranges.unshift(r);
    next = r.pos;
  }
  return ranges.map(r => text.slice(r.pos, r.end))
    .map(c => c.startsWith("/*") ? c.replace(/^\/\*\*?/, "").replace(/\*\/$/, "").split("\n").map(l => l.replace(/^\s*\* ?/, "")).join("\n")
      : c.replace(/^\/\/ ?/, ""))
    .join("\n").trim();
}

const kindOf = n => ts.isFunctionDeclaration(n) ? "function" : ts.isInterfaceDeclaration(n) ? "interface"
  : ts.isTypeAliasDeclaration(n) ? "type" : ts.isClassDeclaration(n) ? "class" : ts.isEnumDeclaration(n) ? "enum" : "const";

function signature(sf, n) {
  const strip = s => s.replace(/^export\s+(default\s+)?/, "");
  if (ts.isFunctionDeclaration(n)) return strip(sf.text.slice(n.getStart(sf), n.body ? n.body.pos : n.end).trim()).replace(/\s*\{?$/, "");
  if (ts.isClassDeclaration(n)) return strip(sf.text.slice(n.getStart(sf), n.members.pos).trim()).replace(/\s*\{$/, "") + " { … }";
  return strip(n.getText(sf));
}

function constSignature(sf, decl, keyword) {
  const name = decl.name.getText(sf);
  if (decl.type) return `${keyword} ${name}: ${decl.type.getText(sf)}`;
  const init = decl.initializer;
  if (!init) return `${keyword} ${name}`;
  if (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) {
    const params = init.parameters.map(p => p.getText(sf)).join(", ");
    return `${keyword} ${name} = (${params})${init.type ? `: ${init.type.getText(sf)}` : ""} => …`;
  }
  const t = init.getText(sf).replace(/\s+/g, " ");
  return `${keyword} ${name} = ${t.length <= 140 ? t : t.slice(0, 120).replace(/\s\S*$/, "") + " …"}`;
}

/** The exports of one TypeScript file, in source order. */
export function exportsOf(path, text) {
  const sf = ts.createSourceFile(path, text, ts.ScriptTarget.ES2022, true);
  const out = [];
  for (const n of sf.statements) {
    const exported = ts.canHaveModifiers(n) && ts.getModifiers(n)?.some(m => m.kind === ts.SyntaxKind.ExportKeyword);
    if (ts.isExportDeclaration(n)) {
      out.push({ name: n.getText(sf).replace(/\s+/g, " "), kind: "re-export", doc: leadingDoc(text, n), sig: n.getText(sf) });
      continue;
    }
    if (!exported) continue;
    const doc = leadingDoc(text, n);
    if (ts.isVariableStatement(n)) {
      const keyword = n.declarationList.flags & ts.NodeFlags.Const ? "const" : "let";
      for (const d of n.declarationList.declarations) out.push({ name: d.name.getText(sf), kind: "const", doc, sig: constSignature(sf, d, keyword) });
    } else if (n.name) out.push({ name: n.name.getText(sf), kind: kindOf(n), doc, sig: signature(sf, n) });
  }
  return out;
}

/** The comment at the top of a file (its purpose), before the first statement. */
function headerOf(text) {
  const lines = [];
  for (const l of text.split("\n")) {
    if (/^\s*\/\//.test(l)) lines.push(l.replace(/^\s*\/\/ ?/, ""));
    else if (l.trim() === "" && !lines.length) continue;
    else break;
  }
  return lines.join(" ").replace(/\s+/g, " ").trim();
}

const apiSlug = p => p.replace(/^core\//, "").replace(/\.ts$/, "").replace(/\//g, "-");
const fence = (lang, s) => { const f = s.includes("```") ? "````" : "```"; return `${f}${lang}\n${s}\n${f}`; };

function apiPage(path, text, cites, lang, prefix, site = "docs") {
  const t = NOTE[lang];
  const header = headerOf(text);
  const items = exportsOf(path, text);
  const parts = [front({ title: path, type: "reference", outline: [2, 3] }), `# \`${path}\`\n`];
  parts.push(`<p class="generated-note">${t.api} <a href="${REPO_EDIT}${path}"><code>${path}</code></a> · <code>npm run docs:gen</code></p>\n`);
  if (lang === "fr") parts.push(`::: info\n${t.lang}\n:::\n`);
  if (header) parts.push(linkPaths(escapeProse(header), { prefix, site }) + "\n");
  parts.push(`**${t.cites}**${lang === "fr" ? " :" : ":"} ` + (cites.length ? cites.map(c => `[${c.title}](${specHref(c.slug, site)})`).join(" · ") : t.none) + "\n");
  parts.push(`## ${t.exports}\n`);
  for (const it of items) {
    parts.push(`### ${it.kind === "re-export" ? "export …" : `\`${it.name}\``} <Badge type="info" text="${it.kind}" />\n`);
    if (it.doc) parts.push(escapeProse(it.doc) + "\n");
    parts.push(fence("ts", it.sig) + "\n");
  }
  return parts.join("\n").replace(/\n{3,}/g, "\n\n");
}

/** Comments become prose: keep code spans, but nothing Vue or HTML would read. */
const escapeProse = s => s.split(/(`[^`]*`)/).map((p, i) => i % 2 ? p : p.replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\{\{/g, "&#123;&#123;")).join("");

/** Code spans that hold `{{` (render marks of Agent Charts): Vue would read them as an expression; outside fenced code. */
const vuePre = md => md.split(/(^```[\s\S]*?^```)/m).map((p, i) => i % 2 ? p
  : p.replace(/`([^`\n]*\{\{[^`\n]*)`/g, (_, c) => `<code v-pre>${c.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</code>`)).join("");

// ------------------------------------------------------------------------------------------------ standards

function standardPage(file, md, lang, prefix, site = "docs") {
  const t = NOTE[lang];
  const title = firstHeading(md) || file;
  let body = relinkMd(md, { site }).replace(/^# .+\n/m, "");
  body = linkPaths(body, { prefix, site });
  body = vuePre(body);
  const head = `# ${title}\n\n<p class="generated-note">${t.std} <a href="${REPO_EDIT}docs/standards/${file}"><code>docs/standards/${file}</code></a> · <code>npm run docs:gen</code></p>\n\n`;
  const fr = lang === "fr" ? `::: info\n${t.lang}\n:::\n\n` : "";
  return front({ title, type: "reference" }) + head + fr + body.replace(/^\n+/, "");
}

// ------------------------------------------------------------------------------------------------ all pages

const SPECS = "reference/advanced/specs";
const API = "reference/advanced/core-api";
/** In the World docs. */
const WORLD_SPECS_DIR = "reference/specs";
const WORLD_API = "reference/core-api";
/** The files of core/, and whether each is documented in the World space (the apps layer). */
const coreFiles = root => walk(join(root, "core"), f => f.endsWith(".ts")).map(f => `core/${f}`);
const isApps = p => layerOf(p) === "apps";

/** The core API of some files: a page each, and their index. */
function apiPages(root, files, std, dir, site, lead) {
  const out = {};
  const api = [];
  for (const p of files) {
    const text = read(p, root);
    // A page of the global space names the standards of its own space only: a World specification that cites a
    // protocol file is the app's business, listed from the World side.
    const cites = std.filter(s => s.slug && s.md.includes(p) && (site === "world" || !WORLD_SPECS.includes(s.slug))).map(s => ({ slug: s.slug, title: s.title }));
    out[`${dir}/${apiSlug(p)}.md`] = apiPage(p, text, cites, "en", "", site);
    api.push({ p, header: headerOf(text), n: exportsOf(p, text).length });
  }
  const t = NOTE.en;
  out[`${dir}/index.md`] = front({ title: t.api_index, type: "reference" }) + `# ${t.api_index}\n\n${lead}\n\n| ${t.files} | ${t.exports} | |\n|---|---|---|\n` +
    api.map(a => `| [\`${a.p}\`](./${apiSlug(a.p)}) | ${a.n} | ${escapeProse(a.header.split(/(?<=[.:])\s/)[0] ?? "").replace(/\|/g, "\\|")} |`).join("\n") + "\n";
  return out;
}

/** The specification files of docs/standards/ (README.md is the index), with their slug, text and title. */
function standards(root) {
  const stdFiles = walk(join(root, "docs/standards"), f => f.endsWith(".md")).filter(f => !f.includes("/") && (f === "README.md" || SPEC(f.replace(/\.md$/, ""))));
  return stdFiles.map(f => ({ file: f, slug: f === "README.md" ? "" : f.replace(/\.md$/, ""), md: read(`docs/standards/${f}`, root) }))
    .map(s => ({ ...s, title: firstHeading(s.md) || s.file }));
}

/** A row of the standards' index (docs/standards/README.md) that names a specification of the World space. */
const worldRow = l => { const m = /^\| \[([\w.-]+)\]\(\1\.md\)/.exec(l); return !!m && WORLD_SPECS.includes(m[1]); };
/** The standards' index without its World rows (global space), or its head and World rows only (World space). */
function splitIndex(md, world) {
  const lines = md.split("\n");
  const firstRow = lines.findIndex(l => l.startsWith("| ["));
  if (!world) return lines.filter(l => !worldRow(l)).join("\n");
  const head = lines.slice(0, firstRow).filter(l => !/^#/.test(l));
  return ["# Specifications of Alta World", "", "The formats of the game, generated from `docs/standards/`. The index of every other specification is in the [global space](DOCS/reference/advanced/specs/).".replace("DOCS", DOCS_URL), "", ...head.slice(head.findIndex(l => l.startsWith("|"))), ...lines.filter(worldRow), ""].join("\n");
}

/** The pages of the World docs: the specifications of the game's formats and the core API of the apps layer's files,
 *  path relative to docs-world/ -> content. */
export function generateWorld(root = ROOT) {
  const out = {};
  const std = standards(root);
  for (const s of std.filter(s => WORLD_SPECS.includes(s.slug))) out[`${WORLD_SPECS_DIR}/${s.slug}.md`] = standardPage(s.file, s.md, "en", "", "world");
  const readme = std.find(s => s.file === "README.md");
  if (readme) out[`${WORLD_SPECS_DIR}/index.md`] = standardPage(readme.file, splitIndex(readme.md, true), "en", "", "world");
  Object.assign(out, apiPages(root, coreFiles(root).filter(isApps), std, WORLD_API, "world", NOTE.en.world_lead.replace("DOCS", DOCS_URL)));
  return out;
}

/** Every generated file, path relative to docs-site/ -> content. Pure: reads the repo, writes nothing.
 *  Advanced section, English only: the specifications (docs/standards/*.md) and the core API (core/**). */
export function generate(root = ROOT) {
  const out = {};
  const std = standards(root);
  for (const s of std.filter(s => !WORLD_SPECS.includes(s.slug))) out[`${SPECS}/${s.slug || "index"}.md`] = standardPage(s.file, s.slug ? s.md : splitIndex(s.md, false), "en", "");
  Object.assign(out, apiPages(root, coreFiles(root).filter(p => !isApps(p)), std, API, "docs", NOTE.en.api_lead));
  return out;
}

/** Each site's generated folders, and their pages. */
export const OUTPUTS = [
  { site: SITE, dirs: [SPECS, API], generate },
  { site: WORLD_SITE, dirs: [WORLD_SPECS_DIR, WORLD_API], generate: generateWorld },
];

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  for (const { site, dirs, generate: gen } of OUTPUTS) {
    const files = gen();
    const where = site === SITE ? "docs-site" : "docs-world";
    if (process.argv.includes("--check")) {
      const have = Object.fromEntries(dirs.flatMap(d => walk(join(site, d)).map(f => [`${d}/${f}`, readFileSync(join(site, d, f), "utf8")])));
      const diff = [...new Set([...Object.keys(files), ...Object.keys(have)])].filter(k => files[k] !== have[k]);
      if (diff.length) { console.error(`reference out of date in ${where} (run npm run docs:gen):\n  ${diff.join("\n  ")}`); process.exit(1); }
      console.log(`reference up to date in ${where} (${Object.keys(files).length} pages)`);
    } else {
      for (const d of dirs) rmSync(join(site, d), { recursive: true, force: true });
      for (const [f, s] of Object.entries(files)) { mkdirSync(dirname(join(site, f)), { recursive: true }); writeFileSync(join(site, f), s); }
      console.log(`wrote ${Object.keys(files).length} reference pages in ${where}`);
    }
  }
}
