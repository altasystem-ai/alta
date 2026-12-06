// The docs for agents (DOCS-V2 §0.9): at the end of the build, every page is also written as clean Markdown next to
// its HTML (`/quickstart` → `/quickstart.md`), without components, with its code blocks drawn from their files; and
// two indexes: /llms.txt (every public English page, by section, with its description) and /llms-full.txt (the
// English pages in one file). French pages get their .md too, and /fr/llms.txt lists them.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { drawExamples, SITE } from "./lib.mjs";

const BASE = "https://docs.altasystem.ai";

const attr = (tag, name) => new RegExp(`${name}="([^"]*)"`).exec(tag)?.[1];
const front = md => {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(md);
  const data = {};
  if (m) for (const line of m[1].split("\n")) { const kv = /^(\w+):\s*(.*)$/.exec(line); if (kv) data[kv[1]] = kv[2].replace(/^"(.*)"$/, "$1"); }
  return { data, body: m ? md.slice(m[0].length) : md };
};
export const mdPath = rel => rel.replace(/(^|\/)index\.md$/, "$1index.md");
export const urlOf = rel => `/${rel.replace(/\.md$/, "").replace(/(^|\/)index$/, "$1")}`;

/** A field table as Markdown, from the generated fields of a schema. */
function fieldTable(tag) {
  const schema = attr(tag, "schema"), object = attr(tag, "object"), only = attr(tag, "only");
  const file = join(SITE, ".generated/fields", `${schema}.json`);
  if (!schema || !existsSync(file)) return "";
  const o = JSON.parse(readFileSync(file, "utf8")).objects.find(x => x.object === object);
  if (!o) return "";
  const fields = only ? o.fields.filter(f => f.name === only || f.name.startsWith(`${only}.`)) : o.fields;
  return ["| Field | Type | Required | Description |", "|---|---|---|---|", ...fields.map(f => `| \`${f.name}\` | ${f.type} | ${f.required ? "yes" : "no"} | ${String(f.description ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ")} |`)].join("\n");
}

/** A page's Markdown for an agent: front matter out, components turned into plain Markdown, examples drawn. */
export function cleanPage(md, rel) {
  const { data, body } = front(md);
  let out = drawExamples(body, { source: rel, strict: false }).md;
  out = out
    .replace(/<p class="example-source">.*?<\/p>\n?/g, "")
    .replace(/<!--[\s\S]*?-->\n?/g, "")
    .replace(/<svg[\s\S]*?<\/svg>\n?/g, m => { const t = /<title[^>]*>([\s\S]*?)<\/title>/.exec(m)?.[1]; return t ? `*Diagram: ${t.trim()}*\n` : ""; })
    .replace(/<Step\b[^>]*>/g, tag => `### ${attr(tag, "title") ?? ""}\n`)
    .replace(/<Prereqs\b[^>]*>/g, tag => `**Before you begin${attr(tag, "time") ? ` (${attr(tag, "time")})` : ""}**\n`)
    .replace(/<TryIt\b[^>]*>/g, tag => (attr(tag, "cmd") ? `**Try it:**\n\n\`\`\`sh\n${attr(tag, "cmd")}\n\`\`\`\n` : "**Try it:**\n"))
    .replace(/<ErrorRef id="([^"]+)" \/>/g, (_, id) => `[\`${id}\`](${BASE}/reference/errors#${id.replace(/[^a-z0-9]+/gi, "-").toLowerCase()})`)
    .replace(/<Callout\b[^>]*>/g, tag => `> **${(attr(tag, "type") ?? "note").replace(/^./, c => c.toUpperCase())}:**`)
    .replace(/<FieldTable\b[^>]*\/>/g, fieldTable)
    .replace(/<NextSteps\s+:items="\[([\s\S]*?)\]"\s*\/>/g, (_, items) => "**Next:**\n\n" + [...items.matchAll(/title:\s*'([^']*)'[\s\S]*?link:\s*'([^']*)'/g)].map(m => `- [${m[1]}](${BASE}${m[2]})`).join("\n") + "\n")
    .replace(/<template #before>/g, "**Before:**\n").replace(/<template #after>/g, "**After:**\n")
    .replace(/<template #json>/g, "**JSON:**\n").replace(/<template #sdk>/g, "**TypeScript SDK:**\n")
    .replace(/^<div class="alta-[\w -]+">\n|^<\/div>\n/gm, "")
    .replace(/<p class="alta-api-caption(?: is-note)?">(.*?)<\/p>/g, (_, s) => `*${s.replace(/<\/?code>/g, "`")}*`)
    .replace(/<\/?(Steps|Step|Prereqs|TryIt|Callout|BeforeAfter|ToolTabs|template|StandardRules|Badge|CopyButton|HeroTerminal)\b[^>]*>\n?/g, "")
    .replace(/<p class="alta-lang-note">(.*?)<\/p>/g, "*$1*")
    .replace(/ \{#[\w-]+\}/g, "")
    .replace(/\]\(\/(?!\/)/g, `](${BASE}/`)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!/^# /m.test(out) && data.title) out = `# ${data.title}\n\n${out}`;
  if (data.description) out = out.replace(/^(# .*\n)/, `$1\n> ${data.description}\n`);
  return { title: data.title ?? rel, description: data.description ?? "", type: data.type ?? "", md: out + "\n" };
}

const SECTIONS = [["Get started", /^(index|quickstart|start\/|troubleshooting|changelog)/], ["Agent Charts", /^charts\//], ["Runtimes", /^runtimes\//], ["Marketplace", /^marketplace\//], ["Build worlds", /^(guides|concepts|recipes)\//], ["UI components", /^ui\//], ["Reference", /^reference\/(?!advanced\/)/], ["Contribute", /^contribute\//]];

/** Writes the .md of every page into `outDir`, and the indexes. `pages` are the site's source paths (`guides/x.md`). */
export function writeLlms(outDir, pages) {
  const done = [];
  for (const rel of pages) {
    if (rel.startsWith("_") || rel.includes("/_")) continue;
    const src = join(SITE, rel);
    if (!existsSync(src)) continue;
    const page = cleanPage(readFileSync(src, "utf8"), rel);
    const target = join(outDir, rel);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, page.md);
    done.push({ rel, ...page });
  }
  for (const [lang, prefix] of [["en", ""], ["fr", "fr/"]]) {
    const mine = done.filter(p => (lang === "fr" ? p.rel.startsWith("fr/") : !p.rel.startsWith("fr/")) && !/reference\/advanced\//.test(p.rel));
    const lines = [`# Alta OS docs${lang === "fr" ? " (français)" : ""}`, "", "> Package agents as Agent Charts for Alta OS and build quests and universes: check them with `alta lint`, install them with `alta install`, play them with `alta dev`. Every page below is also served as Markdown: add `.md` to its address.", ""];
    for (const [name, re] of SECTIONS) {
      const ps = mine.filter(p => re.test(p.rel.slice(prefix.length)));
      if (!ps.length) continue;
      lines.push(`## ${name}`, "", ...ps.map(p => `- [${p.title}](${BASE}/${p.rel})${p.description ? `: ${p.description}` : ""}`), "");
    }
    if (lang === "en") lines.push("## Optional", "", `- [Core API and specifications](${BASE}/reference/advanced/): the generated reference of the code, in English.`, "");
    writeFileSync(join(outDir, prefix, "llms.txt"), lines.join("\n"));
    if (lang === "en") writeFileSync(join(outDir, "llms-full.txt"), mine.map(p => `<!-- ${BASE}${urlOf(p.rel)} -->\n${p.md}`).join("\n---\n\n"));
  }
  return done.length;
}
