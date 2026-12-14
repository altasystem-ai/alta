// The docs for agents (DOCS-V2 §0.9): at the end of the build, every page is also written as clean Markdown next to
// its HTML (`/quickstart` → `/quickstart.md`), without components, with its code blocks drawn from their files; and
// two indexes: /llms.txt (a summary, instructions for an agent, then every public English page by section with its
// description, the pages to read first leading each section) and /llms-full.txt (the English pages in one file).
// The French pages are out of the build for now (srcExclude in each space's config).
// Every space of the documentation uses it (sites.mjs, SPACES), each at its own address.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { drawExamples, ROOT, SITE } from "./lib.mjs";
import { DOCS_URL, ORIGIN, WORLD_URL, linkTarget, spaceById, urlOf as spaceUrl } from "./sites.mjs";

/** What differs between the spaces: their sections, their summary and their optional part. A space without an entry
 *  gets its title, one section and no optional part (llmsOf). */
export const LLMS_SITES = {
  docs: {
    title: "Alta OS docs", enOnly: /reference\/advanced\//,
    summary: "Alta OS installs, proves and repairs AI agents on a person's own machine. An agent is packaged as an Agent Chart: one folder whose `chart.json` says what the agent needs. The `alta` command creates a chart, checks it (`alta lint`), installs it (`alta install`) and publishes it to a charts repository.",
    instructions: [
      "Every page below is Markdown. The same page for a person is at the same address without `.md`. The whole site in one file: " + DOCS_URL + "/llms-full.txt.",
      "Start with the Quickstart. To write a chart, run `alta chart new`, then `alta lint` after every change: what `alta lint` accepts, the engine installs. Never invent a field, an executor or a check type: the reference lists every one. `alta help --json` and `alta lint --json` print the same facts for a program.",
      "`alta install` without `--yes` only prints the plan. Run it with `--yes` only after the owner of the machine has read the plan and agreed.",
    ],
    first: ["start/quickstart.md", "start/alta-os.md", "start/install.md", "start/how-it-works.md", "start/agents.md", "charts/index.md", "charts/concepts/overview.md", "charts/tour.md", "charts/guides/flow-from-claude-agents.md", "charts/guides/ship-flows.md", "reference/advanced/specs/alta-flow-0.1.md", ...["anatomy", "values", "needs", "sign-ins", "parts", "dependencies", "proofs", "repairs", "conditions", "locality", "trust"].map(c => `charts/concepts/${c}.md`),
      "marketplace/index.md", "marketplace/find-and-install.md", "marketplace/publish.md", "runtimes/index.md", "runtimes/write-an-adapter.md", "ui/index.md", "ui/quickstart.md",
      "reference/index.md", "reference/cli/index.md", "reference/standards/chart.md", "reference/errors.md"],
    sections: [["Get started", /^(start\/|troubleshooting)/], ["Charts", /^(charts|recipes)\//], ["Registry", /^marketplace\//], ["Extend", /^(runtimes|ui)\//], ["Reference", /^reference\/(?!advanced\/)/]],
    optionalPages: /^(index|changelog|contribute\/)/,
    // The format of a flow is a specification an author's agent needs whole: listed with the charts, in English.
    also: { "reference/advanced/specs/alta-flow-0.1.md": "Charts" },
    optional: [`Core API and specifications`, `${DOCS_URL}/reference/advanced/`, "the generated reference of the code, in English."],
  },
  world: {
    title: "Alta World docs", enOnly: /reference\/(specs|core-api)\//,
    summary: "Write quest packs and worlds for Alta World: check them with `alta lint`, play them with `alta world dev`. Every page below is also served as Markdown: add `.md` to its address.",
    sections: [["Get started", /^(index|quickstart|troubleshooting|changelog|guides\/index)/], ["Quests", /^guides\/(quests\/|quest-pack|catalog|tools\/)/], ["Worlds", /^guides\/(universes|onboarding|cinematics|missions)\//], ["Concepts", /^concepts\//], ["Recipes", /^recipes\//], ["UI", /^ui\//], ["Reference", /^reference\/(?!specs\/|core-api\/)/]],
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
export function cleanPage(md, rel, site = "docs") {
  /** A path of a link in a page of `site` -> its full address (a path of another space keeps its own base). */
  const full = path => { const t = linkTarget(site, path); return t ? `${ORIGIN}${t.path}` : path; };
  const { data, body } = front(md);
  let out = drawExamples(body, { source: rel, strict: false }).md;
  out = out
    .replace(/<p class="example-source">.*?<\/p>\n?/g, "")
    .replace(/<!--[\s\S]*?-->\n?/g, "")
    .replace(/<svg[\s\S]*?<\/svg>\n?/g, m => { const t = /<title[^>]*>([\s\S]*?)<\/title>/.exec(m)?.[1]; return t ? `*Diagram: ${t.trim()}*\n` : ""; })
    .replace(/<Step\b[^>]*>/g, tag => `### ${attr(tag, "title") ?? ""}\n`)
    .replace(/<Prereqs\b[^>]*>/g, tag => `**Before you begin${attr(tag, "time") ? ` (${attr(tag, "time")})` : ""}**\n`)
    .replace(/<TryIt\b[^>]*>/g, tag => (attr(tag, "cmd") ? `**Try it:**\n\n\`\`\`sh\n${attr(tag, "cmd")}\n\`\`\`\n` : "**Try it:**\n"))
    .replace(/<ErrorRef id="([^"]+)" \/>/g, (_, id) => `[\`${id}\`](${DOCS_URL}/reference/errors#${id.replace(/[^a-z0-9]+/gi, "-").toLowerCase()})`)
    .replace(/<Callout\b[^>]*>/g, tag => `> **${(attr(tag, "type") ?? "note").replace(/^./, c => c.toUpperCase())}:**`)
    .replace(/<FieldTable\b[^>]*\/>/g, fieldTable)
    .replace(/<NextSteps\s+:items="\[([\s\S]*?)\]"\s*\/>/g, (_, items) => "**Next:**\n\n" + [...items.matchAll(/title:\s*'([^']*)'[\s\S]*?link:\s*'([^']*)'/g)].map(m => `- [${m[1]}](${m[2].startsWith("/") ? full(m[2]) : m[2]})`).join("\n") + "\n")
    .replace(/<template #before>/g, "**Before:**\n").replace(/<template #after>/g, "**After:**\n")
    .replace(/<template #json>/g, "**JSON:**\n").replace(/<template #sdk>/g, "**TypeScript SDK:**\n")
    .replace(/^<div class="alta-[\w -]+">\n|^<\/div>\n/gm, "")
    .replace(/<p class="alta-api-caption(?: is-note)?">(.*?)<\/p>/g, (_, s) => `*${s.replace(/<\/?code>/g, "`")}*`)
    .replace(/<\/?(Steps|Step|Prereqs|TryIt|Callout|BeforeAfter|ToolTabs|template|StandardRules|Badge|CopyButton|HeroTerminal)\b[^>]*>\n?/g, "")
    .replace(/<p class="alta-lang-note">(.*?)<\/p>/g, "*$1*")
    .replace(/ \{#[\w-]+\}/g, "")
    .replace(/\]\((\/(?!\/)[^)\s]*)/g, (_, path) => `](${full(path)}`)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!/^# /m.test(out) && data.title) out = `# ${data.title}\n\n${out}`;
  if (data.description) out = out.replace(/^(# .*\n)/, `$1\n> ${data.description}\n`);
  return { title: data.title ?? rel, description: data.description ?? "", type: data.type ?? "", md: out + "\n" };
}

/** Writes the .md of every page into `outDir`, and the indexes. `pages` are the site's source paths (`guides/x.md`);
 *  `site` is the id of a space (sites.mjs). */
export function writeLlms(outDir, pages, site = "docs") {
  const { dir, base: BASE, title, summary, sections: SECTIONS, enOnly, optional, instructions = [], first = [], optionalPages, also = {} } = llmsOf(site);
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
  for (const [lang, prefix] of [["en", ""]]) {
    const mine = done.filter(p => (lang === "fr" ? p.rel.startsWith("fr/") : !p.rel.startsWith("fr/")) && (!enOnly.test(p.rel) || (lang === "en" && p.rel in also)));
    const lines = [`# ${title}${lang === "fr" ? " (français)" : ""}`, "", `> ${summary}`, "", ...(lang === "en" ? instructions.flatMap(l => [l, ""]) : [])];
    // The pages an agent reads first lead their section (`first`, in that order); the others follow by path.
    const rank = p => { const i = first.indexOf(p.rel.slice(prefix.length)); return i < 0 ? first.length : i; };
    const line = p => `- [${p.title}](${BASE}/${p.rel})${p.description ? `: ${p.description}` : ""}`;
    for (const [name, re] of SECTIONS) {
      const ps = mine.filter(p => (also[p.rel] ?? (re.test(p.rel.slice(prefix.length)) ? name : "")) === name).sort((a, b) => rank(a) - rank(b));
      if (!ps.length) continue;
      lines.push(`## ${name}`, "", ...ps.map(line), "");
    }
    // What an agent may skip: the pages of `optionalPages`, then the generated reference.
    const extra = optionalPages ? mine.filter(p => optionalPages.test(p.rel.slice(prefix.length))) : [];
    if (extra.length || (lang === "en" && optional)) lines.push("## Optional", "", ...extra.map(line), ...(lang === "en" && optional ? [`- [${optional[0]}](${optional[1]}): ${optional[2]}`] : []), "");
    writeFileSync(join(outDir, prefix, "llms.txt"), lines.join("\n"));
    if (lang === "en") writeFileSync(join(outDir, "llms-full.txt"), mine.map(p => `<!-- ${BASE}${urlOf(p.rel)} -->\n${p.md}`).join("\n---\n\n"));
  }
  return done.length;
}
