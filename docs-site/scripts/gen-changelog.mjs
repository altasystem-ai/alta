#!/usr/bin/env node
// The changelog pages, from the repository's one CHANGELOG.md. Each version lists the changes of the protocol and the
// engine under their headings (Standards, CLI, …), and the changes of an app built on the engine under the app's
// title (a `### <title>` of SPACES, sites.mjs). The global space shows the first, each product space its own: the
// global changelog names no app (tests/docs-no-game.test.ts reads the generated page).
// English only, like the CLI's messages: each space's French page points at the English one.
// Usage: node docs-site/scripts/gen-changelog.mjs [--check]
import { fileURLToPath } from "node:url";
import { front, read, ROOT, writeOrCheck } from "./lib.mjs";
import { DOCS_URL, ORIGIN, PRODUCTS, spaceOfPath } from "./sites.mjs";

const APPS = PRODUCTS.map(s => s.title);

/** The versions of the changelog: their heading, their lead, and their sections (heading -> text). */
export function versionsOf(md) {
  return md.split(/^(?=## )/m).filter(v => v.startsWith("## ")).map(v => {
    const [head, ...rest] = v.split(/^(?=### )/m);
    const [title, ...lead] = head.trimEnd().split("\n");
    return { title: title.replace(/^## /, ""), lead: lead.join("\n").trim(), sections: rest.map(s => ({ title: s.split("\n")[0].replace(/^### /, ""), body: s.split("\n").slice(1).join("\n").trim() })) };
  });
}

/** The full addresses of the changelog (it is read on GitHub too), as a page of `space` writes them: a page of its own
 *  space by its path, another space's page by its path (a product) or its address (the global space). */
const relink = (md, space) => md.replace(new RegExp(`\\]\\(${ORIGIN.replace(/\./g, "\\.")}(/[^)]*)\\)`, "g"), (all, path) => {
  const to = spaceOfPath(path);
  if (to.id === space.id) return `](${path.slice(to.base.length - 1)})`;
  return to.base === "/" ? all : `](${path})`;
});

const LEAD = {
  docs: "What changed for authors in the standards, the SDK, the CLI, the MCP and the docs, newest first. Each entry is **Added**, **Changed** or **Breaking**; a breaking entry says what to change in your files. The changes of an app built on the engine are in that app's docs.",
  app: title => `What changed in ${title}'s formats, commands and docs, newest first. Each entry is **Added**, **Changed** or **Breaking**; a breaking entry says what to change in your files. The changes of the protocol and the engine are on the [changelog of the Alta docs](${DOCS_URL}/changelog).`,
};

/** The changelog page of each space, path relative to the repository -> content. */
export function generate(root = ROOT) {
  const versions = versionsOf(read("CHANGELOG.md", root));
  const page = (description, lead, body) => front({ title: "Changelog", type: "reference", description }) + `# Changelog\n\n${lead}\n\n${body.join("\n\n")}\n`;
  const out = {
    "docs-site/changelog.md": page("What changed for authors in the standards, the SDK, the CLI, the MCP and the docs.", LEAD.docs,
      versions.map(v => [`## ${v.title}`, v.lead, ...v.sections.filter(s => !APPS.includes(s.title)).map(s => `### ${s.title}\n\n${s.body}`)].filter(Boolean).join("\n\n"))),
  };
  for (const s of PRODUCTS) {
    const own = versions.map(v => ({ ...v, body: v.sections.filter(x => x.title === s.title).map(x => x.body).join("\n\n") })).filter(v => v.body);
    if (!own.length) continue;
    out[`${s.dir}/changelog.md`] = page(`What changed in ${s.title}'s formats, commands and docs.`, LEAD.app(s.title), own.map(v => `## ${v.title}\n\n${v.body}`));
  }
  return Object.fromEntries(Object.entries(out).map(([f, md]) => [f, relink(md, [...PRODUCTS, { id: "docs", base: "/", dir: "docs-site" }].find(s => f.startsWith(`${s.dir}/`)))]));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) writeOrCheck(generate(), process.argv.includes("--check"), "changelog", ROOT);
