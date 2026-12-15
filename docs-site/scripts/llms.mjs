// The docs for agents: at the end of the build, every page is also written as clean Markdown next to its HTML
// (`/start/quickstart` → `/start/quickstart.md`), without components, with its code blocks drawn from their files and
// its links to other pages of the docs leading to their Markdown (an agent that reads Markdown stays in Markdown); and
// the indexes, written for a reader whose tool cuts a long file (between 14,000 and 32,000 characters by tool):
//   /llms.txt            a summary, the rules for an agent and the pages asked most, all within its first 2,000
//                        characters; then the whole files and their size; then every public English page by section
//                        with its description, the pages to read first leading each section;
//   /llms-<section>.txt  the pages of one section in one file (a space with one section has none);
//   /llms-full.txt       every public English page in one file.
// The French pages are out of the build for now (srcExclude in each space's config).
// Every space of the documentation uses it (sites.mjs, SPACES), each at its own address.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { descriptionFromLead, drawExamples, ROOT, segments, SITE, sourceOf } from "./lib.mjs";
import { DOCS_URL, ORIGIN, WORLD_URL, linkTarget, pathOf, spaceById, urlOf as spaceUrl } from "./sites.mjs";

/** What differs between the spaces: their sections ([name, the pages it holds, the name of its whole file]), their
 *  summary, their instructions for an agent, the pages asked most and their optional part. A space without an entry
 *  gets its title, one section and no optional part (llmsOf). */
export const LLMS_SITES = {
  docs: {
    title: "Alta OS docs", enOnly: /reference\/advanced\//,
    summary: "Agent Charts are an open standard (`alta.chart/0.1`): one folder whose `chart.json` says what an agent needs. Alta OS is the engine that installs, proves and repairs charts on a machine: a Mac app today, a Linux server in alpha. The `alta` command (`npm install --global @altasystem/cli`, Node 20 or later) creates, lints, installs and publishes charts.",
    // A paragraph, or a list (an array). Each rule is a fact of the `alta` command (`alta help`, `alta help lint`…):
    // tests/docs-site.test.ts checks each against `alta help --json`.
    instructions: [
      "Rules for an agent that writes or installs a chart:",
      [
        "Start a chart with `alta chart new <dir> --kind agent`. Do not write `chart.json` from nothing.",
        "Run `alta lint <dir>` after every change, and fix each problem as its `fix:` line says.",
        "Do not invent a field, an executor, a check type or a repair kind: these lists are closed, and the reference lists every one.",
        "To see what an install would do, run `alta template <dir>`: it changes nothing.",
        "`alta install <chart>` only prints the plan. Add `--yes` only after the owner of the machine has agreed to it.",
        "For a program, use the `--json` forms: `alta help --json`, `alta lint --json`, `alta template --json`.",
        "Do not put a secret in a chart: `alta lint` refuses it, and a secret is asked by the step that needs it.",
      ],
    ],
    // The pages asked most, linked within the first 2,000 characters; one that is not written yet is left out.
    asked: [["Quickstart", "start/quickstart.md"], ["Install a chart on a Mac", "start/first-install.md"], ["CLI reference", "reference/cli/index.md"],
      ["chart.json fields", "reference/standards/chart.md"], ["Errors", "reference/errors.md"], ["Glossary", "reference/glossary.md"]],
    // The pages that lead their section, in this order. Every one exists (tests/docs-site.test.ts).
    first: ["start/quickstart.md", "start/first-install.md", "start/alta-os.md", "start/install.md", "start/how-it-works.md", "start/agents.md", "charts/index.md", "charts/concepts/overview.md", "charts/tour.md", "charts/guides/flow-from-claude-agents.md", "charts/guides/ship-flows.md", "reference/advanced/specs/alta-flow-0.1.md", ...["anatomy", "values", "needs", "sign-ins", "parts", "dependencies", "proofs", "repairs", "conditions", "locality", "trust"].map(c => `charts/concepts/${c}.md`),
      "marketplace/index.md", "marketplace/find-and-install.md", "marketplace/publish.md", "runtimes/index.md", "runtimes/write-an-adapter.md", "ui/index.md", "ui/quickstart.md",
      "reference/index.md", "reference/cli/index.md", "reference/standards/chart.md", "reference/errors.md", "reference/glossary.md",
      ...["chart", "lint", "template", "install"].map(c => `reference/cli/${c}.md`), ...["executors", "checks", "closed-lists"].map(c => `reference/standards/${c}.md`)],
    sections: [["Get started", /^(start\/|troubleshooting)/, "start"], ["Charts", /^(charts|recipes)\//, "charts"], ["Store", /^marketplace\//, "store"], ["Extend", /^(runtimes|ui)\//, "extend"], ["Reference", /^reference\/(?!advanced\/)/, "reference"]],
    optionalPages: /^(index|changelog|contribute\/)/,
    // The format of a flow is a specification an author's agent needs whole: listed with the charts, in English.
    also: { "reference/advanced/specs/alta-flow-0.1.md": "Charts" },
    optional: [`Core API and specifications`, `${DOCS_URL}/reference/advanced/`, "the generated reference of the code, in English."],
  },
  world: {
    title: "Alta World docs", enOnly: /reference\/(specs|core-api)\//,
    summary: "Write quest packs and worlds for Alta World: check them with `alta lint`, play them with `alta world dev`. Every page below is also served as Markdown: add `.md` to its address.",
    first: ["quickstart.md", "index.md", "guides/index.md", "troubleshooting.md"],
    sections: [["Get started", /^(index|quickstart|troubleshooting|changelog|guides\/index)/, "start"], ["Quests", /^guides\/(quests\/|quest-pack|catalog|tools\/)/], ["Worlds", /^guides\/(universes|onboarding|cinematics|missions)\//], ["Concepts", /^concepts\//], ["Recipes", /^recipes\//], ["UI", /^ui\//], ["Reference", /^reference\/(?!specs\/|core-api\/)/]],
    optional: ["Specifications and core API", `${WORLD_URL}/reference/`, "the formats of the game and the reference of its code, generated from the repository, in English."],
  },
};

/** The llms.txt details of a space: its folder and address from SPACES, the rest from LLMS_SITES or a default. */
export function llmsOf(id) {
  const space = spaceById(id);
  const own = LLMS_SITES[id] ?? {
    title: `${space.title} docs`, enOnly: /^$/, sections: [["Pages", /./]],
    summary: `The documentation of ${space.title}. Every page below is also served as Markdown: add \`.md\` to its address.`,
  };
  return { dir: join(ROOT, space.dir), base: spaceUrl(id), ...own };
}

/** The name of a section's whole file: `llms-<slug>.txt`, the slug given with the section or read from its name. */
export const sectionFile = ([name, , slug]) => `llms-${slug ?? name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.txt`;

/** How a file of `chars` characters reads to an agent's tool, which cuts a long answer (between 14,000 and 32,000
 *  characters by tool): "small" is read whole by every tool, "medium" is cut by some, "large" by most. */
export const sizeClass = chars => (chars <= 14_000 ? "small" : chars <= 32_000 ? "medium" : "large");
/** The size of a text as llms.txt says it: "63 KB, large". */
export const sizeOf = text => `${Math.max(1, Math.round(Buffer.byteLength(text) / 1024))} KB, ${sizeClass(text.length)}`;

const attr = (tag, name) => new RegExp(`${name}="([^"]*)"`).exec(tag)?.[1];
const unquote = v => { if (/^".*"$/.test(v)) { try { return JSON.parse(v); } catch { return v.slice(1, -1); } } return /^'.*'$/.test(v) ? v.slice(1, -1).replace(/''/g, "'") : v; };
const front = md => {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(md);
  const data = {};
  if (m) for (const line of m[1].split("\n")) { const kv = /^(\w+):\s*(.*)$/.exec(line); if (kv) data[kv[1]] = unquote(kv[2].trim()); }
  return { data, body: m ? md.slice(m[0].length) : md };
};
export const mdPath = rel => rel.replace(/(^|\/)index\.md$/, "$1index.md");
export const urlOf = rel => `/${rel.replace(/\.md$/, "").replace(/(^|\/)index$/, "$1")}`;

/** The source files a space keeps out of its build: no Markdown twin is written for them. */
const UNBUILT = /^(fr\/|scripts\/|README\.md$|GLOSSARY\.md$)|(^|\/)_/;
/** The address of the Markdown twin of a path of the site (`/world/guides/x#a` → `${ORIGIN}/world/guides/x.md#a`,
 *  `/charts/` → `${ORIGIN}/charts/index.md`), or undefined when no page built in English is there (a French page, a
 *  file such as a picture or llms.txt, an address that leads nowhere). */
export function twinOf(path) {
  const at = path.indexOf("#");
  const src = sourceOf(at < 0 ? path : path.slice(0, at));
  if (!src || UNBUILT.test(src.file)) return undefined;
  return `${ORIGIN}${pathOf(src.space)}/${src.file}${at < 0 ? "" : path.slice(at)}`;
}

/** A link written in the page `rel` of the space `site` -> the address an agent follows: the Markdown twin of a page
 *  of the docs (this space's or another's), the full address of anything else on the site; a link that leaves the
 *  documentation or stays on the page is kept as it is. */
export function agentLink(href, rel, site = "docs") {
  if (href.startsWith("#") || href.startsWith("//") || (/^[a-z][a-z0-9+.-]*:/i.test(href) && !(href === ORIGIN || href.startsWith(`${ORIGIN}/`) || href.startsWith(`${ORIGIN}#`)))) return href;
  // A relative link is read from the page's own folder.
  const path = href.startsWith("/") || href.startsWith(ORIGIN) ? href : posix.join("/", posix.dirname(rel), href);
  const t = linkTarget(site, path);
  return t ? twinOf(t.path) ?? `${ORIGIN}${t.path}` : href;
}

/** The rules of `alta lint`, for the space each one's section is in (docs-site/.generated/rules.json). */
let rules;
const ruleSpace = id => {
  rules ??= existsSync(join(SITE, ".generated/rules.json")) ? JSON.parse(readFileSync(join(SITE, ".generated/rules.json"), "utf8")) : [];
  const space = rules.find(r => r.id === id)?.space;
  return space && space !== "protocol" && spaceById(space) ? space : "docs";
};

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

/** A page's Markdown for an agent: front matter out, components turned into plain Markdown, examples drawn, links to
 *  the pages of the docs written as the address of their Markdown twin. */
export function cleanPage(md, rel, site = "docs") {
  const full = href => agentLink(href, rel, site);
  const { data, body } = front(md);
  let out = drawExamples(body, { source: rel, strict: false }).md;
  out = out
    .replace(/<p class="example-source">.*?<\/p>\n?/g, "")
    .replace(/<!--[\s\S]*?-->\n?/g, "")
    .replace(/<svg[\s\S]*?<\/svg>\n?/g, m => { const t = /<title[^>]*>([\s\S]*?)<\/title>/.exec(m)?.[1]; return t ? `*Diagram: ${t.trim()}*\n` : ""; })
    .replace(/<Step\b[^>]*>/g, tag => `### ${attr(tag, "title") ?? ""}\n`)
    .replace(/<Prereqs\b[^>]*>/g, tag => `**Before you begin${attr(tag, "time") ? ` (${attr(tag, "time")})` : ""}**\n`)
    .replace(/<TryIt\b[^>]*>/g, tag => (attr(tag, "cmd") ? `**Try it:**\n\n\`\`\`sh\n${attr(tag, "cmd")}\n\`\`\`\n` : "**Try it:**\n"))
    .replace(/<ErrorRef id="([^"]+)" \/>/g, (_, id) => `[\`${id}\`](${spaceUrl(ruleSpace(id))}/reference/errors#${id.replace(/[^a-z0-9]+/gi, "-").toLowerCase()})`)
    .replace(/<Callout\b[^>]*>/g, tag => `> **${(attr(tag, "type") ?? "note").replace(/^./, c => c.toUpperCase())}:**`)
    .replace(/<FieldTable\b[^>]*\/>/g, fieldTable)
    .replace(/<NextSteps\s+:items="\[([\s\S]*?)\]"\s*\/>/g, (_, items) => "**Next:**\n\n" + [...items.matchAll(/title:\s*'([^']*)'[\s\S]*?link:\s*'([^']*)'/g)].map(m => `- [${m[1]}](${m[2]})`).join("\n") + "\n")
    .replace(/<template #before>/g, "**Before:**\n").replace(/<template #after>/g, "**After:**\n")
    .replace(/<template #json>/g, "**JSON:**\n").replace(/<template #sdk>/g, "**TypeScript SDK:**\n")
    .replace(/^<div class="alta-[\w -]+">\n|^<\/div>\n/gm, "")
    .replace(/<p class="alta-api-caption(?: is-note)?">(.*?)<\/p>/g, (_, s) => `*${s.replace(/<\/?code>/g, "`")}*`)
    .replace(/<\/?(Steps|Step|Prereqs|TryIt|Callout|BeforeAfter|ToolTabs|template|StandardRules|Badge|CopyButton)\b[^>]*>\n?/g, "")
    .replace(/<p class="alta-lang-note">(.*?)<\/p>/g, "*$1*")
    .replace(/ \{#[\w-]+\}/g, "");
  // Links, in the prose only (a code block or a code span may hold `](`): Markdown links and raw HTML links.
  out = segments(out).map(s => ("prose" in s ? s.prose.split(/(`+[^`\n]*`+)/).map((part, i) => (i % 2 ? part
    : part.replace(/\]\(([^)\s]+)/g, (_, href) => `](${full(href)}`).replace(/(\shref=")([^"]*)"/g, (_, pre, href) => `${pre}${full(href)}"`))).join("") : s.raw)).join("");
  out = out.replace(/\n{3,}/g, "\n\n").trim();
  if (!/^# /m.test(out) && data.title) out = `# ${data.title}\n\n${out}`;
  if (data.description) out = out.replace(/^(# .*\n)/, `$1\n> ${data.description}\n`);
  // What the index says of the page: its description, or its lead when it has none (the generated reference pages).
  return { title: data.title ?? rel, description: data.description ?? descriptionFromLead(md) ?? "", type: data.type ?? "", md: out + "\n" };
}

/** Writes the .md of every page into `outDir`, and the indexes. `pages` are the site's source paths (`guides/x.md`);
 *  `site` is the id of a space (sites.mjs). */
export function writeLlms(outDir, pages, site = "docs") {
  const { dir, base: BASE, title, summary, sections: SECTIONS, enOnly, optional, instructions = [], asked = [], first = [], optionalPages, also = {} } = llmsOf(site);
  const done = [];
  for (const rel of pages) {
    if (rel.startsWith("_") || rel.includes("/_")) continue;
    const src = join(dir, rel);
    if (!existsSync(src)) continue;
    const page = cleanPage(readFileSync(src, "utf8"), rel, site);
    const target = join(outDir, rel);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, page.md);
    done.push({ rel, ...page });
  }
  // English only for now: the French pages are kept in the repository, out of the build.
  const mine = done.filter(p => !p.rel.startsWith("fr/") && (!enOnly.test(p.rel) || p.rel in also));
  // The pages an agent reads first lead their section (`first`, in that order); the others follow by path.
  const rank = p => { const i = first.indexOf(p.rel); return i < 0 ? first.length : i; };
  const line = p => `- [${p.title}](${BASE}/${p.rel})${p.description ? `: ${p.description}` : ""}`;
  const parts = SECTIONS.map(s => ({ name: s[0], file: sectionFile(s), pages: mine.filter(p => (also[p.rel] ?? (s[1].test(p.rel) ? s[0] : "")) === s[0]).sort((a, b) => rank(a) - rank(b)) })).filter(s => s.pages.length);
  // The whole files: one per section (when the space has several), then every page; the pages in the index's order.
  const whole = (name, ps) => `# ${title}: ${name}\n\n> ${ps.length} pages in one file, each under the address of its Markdown. The index of the docs: ${BASE}/llms.txt\n\n` + ps.map(p => `<!-- ${BASE}/${p.rel} -->\n${p.md}`).join("\n---\n\n");
  const listed = new Set(parts.flatMap(s => s.pages));
  const files = [...(parts.length > 1 ? parts.map(s => ({ name: s.name, file: s.file, text: whole(s.name, s.pages) })) : []),
    { name: "Every page", file: "llms-full.txt", text: whole("every page", [...listed, ...mine.filter(p => !listed.has(p))]) }];
  for (const f of files) writeFileSync(join(outDir, f.file), f.text);

  const lines = [`# ${title}`, "", `> ${summary}`, ""];
  for (const block of instructions) lines.push(...(Array.isArray(block) ? block.map(l => `- ${l}`) : [block]), "");
  // The pages asked most, those that are written.
  const top = asked.filter(([, rel]) => mine.some(p => p.rel === rel));
  if (top.length) lines.push(`Pages asked most: ${top.map(([name, rel]) => `[${name}](${BASE}/${rel})`).join(", ")}.`, "");
  if (instructions.length) lines.push("Every page below is Markdown, and so are the links inside it. The same page for a person is at the same address without `.md`.", "");
  lines.push(`Whole files (${files.length > 1 ? "one per section, then every page; " : ""}a tool that cuts long answers reads a small file whole, a medium one in part, a large one only as a download):`, "",
    ...files.map(f => `- [${f.name}](${BASE}/${f.file}): ${sizeOf(f.text)}`), "");
  for (const s of parts) lines.push(`## ${s.name}`, "", ...s.pages.map(line), "");
  // What an agent may skip: the pages of `optionalPages`, then the generated reference.
  const extra = optionalPages ? mine.filter(p => optionalPages.test(p.rel)) : [];
  if (extra.length || optional) lines.push("## Optional", "", ...extra.map(line), ...(optional ? [`- [${optional[0]}](${twinOf(optional[1].slice(ORIGIN.length)) ?? optional[1]}): ${optional[2]}`] : []), "");
  writeFileSync(join(outDir, "llms.txt"), lines.join("\n"));
  return done.length;
}
