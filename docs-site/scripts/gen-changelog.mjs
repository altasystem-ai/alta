#!/usr/bin/env node
// The changelog pages. From 0.4.0 on, a version is read from the changelogs of the two packages an author installs
// (tools/cli and packages/sdk, written by changesets at each release): a change both list is shown once, and a change
// that names an app is on that app's page. Before, the repository's CHANGELOG.md: each version lists the changes of the protocol and the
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

/** The packages an author installs, whose changelogs hold the versions after those of CHANGELOG.md. */
const PACKAGES = ["tools/cli/CHANGELOG.md", "packages/sdk/CHANGELOG.md"];
/** The words of an app: a change that holds one is on the app's page (the list of tests/docs-no-game.test.ts). */
const APP_WORDS = /(?<![\p{L}\p{N}_])(?:games?|players?|quests?|universes?|cinematics?|alta\s+world|worlds?)(?![\p{L}\p{N}_])/iu;
const LEVELS = { "Major Changes": "Breaking", "Minor Changes": "Added and changed", "Patch Changes": "Fixed" };
const newerFirst = (a, b) => { const [x, y] = [a, b].map(v => v.split(".").map(Number)); return y[0] - x[0] || y[1] - x[1] || y[2] - x[2]; };
/** A file of this repository a changeset names: a reader of the docs gets its name, not our folders. */
const OUR_FILE = /(^|[\s`(])(?:core|server|tests|client)\/(?:[\w.-]+\/)*([\w.-]+)/g;
/** Prose of a changeset as a page may hold it: one line per paragraph or item (a code span cut before a `<` would open a
 *  tag), and a `<` outside code escaped. */
const unwrap = md => md.split(/(```[\s\S]*?```)/).map((part, i) => (i % 2 ? part : part.replace(/([^\n])\n +(?![-*\s]|\d+\. |```)/g, "$1 "))).join("");
const prose = md => unwrap(md).replace(OUR_FILE, "$1$2").split(/(```[\s\S]*?```|`[^`]*`)/).map((part, i) => (i % 2 ? part : part.replace(/</g, "&lt;"))).join("");

/** The versions the packages published after `since`: `{ title, levels: { <level>: [{ text, app }] } }`, newest first. */
export function publishedAfter(since, changelogs) {
  const out = new Map(), seen = new Set();
  for (const md of changelogs) {
    for (const v of versionsOf(md)) {
      if (newerFirst(v.title, since) >= 0) continue;
      const levels = out.get(v.title) ?? {};
      out.set(v.title, levels);
      for (const s of v.sections) {
        for (const entry of s.body.split(/^(?=- )/m)) {
          const m = /^- (?:([0-9a-f]{7,40}): )?([\s\S]*)$/.exec(entry.trimEnd());
          if (!m || /^Updated dependencies/.test(m[2]) || /^@altasystem\/[\w-]+@/.test(m[2])) continue;
          const key = `${v.title} ${m[2].replace(/\s+/g, " ")}`;
          if (seen.has(key)) continue;
          seen.add(key);
          (levels[LEVELS[s.title] ?? s.title] ??= []).push({ text: `- ${prose(m[2])}`, app: APP_WORDS.test(m[2]) });
        }
      }
    }
  }
  return [...out].sort(([a], [b]) => newerFirst(a, b)).map(([title, levels]) => ({ title, levels }));
}
/** One published version as a page shows it: the changes of an app, or all the others; empty when it has none. */
const publishedBody = (v, app) => Object.values(LEVELS).map(l => [l, (v.levels[l] ?? []).filter(e => e.app === app)]).filter(([, es]) => es.length)
  .map(([l, es]) => `### ${l}\n\n${es.map(e => e.text).join("\n")}`).join("\n\n");

/** The full addresses of the changelog (it is read on GitHub too), as a page of `space` writes them: a page of its own
 *  space by its path, another space's page by its path (a product) or its address (the global space). */
const relink = (md, space) => md.replace(new RegExp(`\\]\\(${ORIGIN.replace(/\./g, "\\.")}(/[^)]*)\\)`, "g"), (all, path) => {
  const to = spaceOfPath(path);
  if (to.id === space.id) return `](${path.slice(to.base.length - 1)})`;
  return to.base === "/" ? all : `](${path})`;
});

const LEAD = {
  docs: "What changed for authors in the standards, the SDK, the CLI, the MCP and the docs, newest first. From 0.4.0 on, a version is what `@altasystem/cli` and `@altasystem/sdk` published on npm under that number; `alta help` prints the version installed on its first line. The changes of an app built on the engine are in that app's docs.",
  app: title => `What changed in ${title}'s formats, commands and docs, newest first. Each entry is **Added**, **Changed** or **Breaking**; a breaking entry says what to change in your files. The changes of the protocol and the engine are on the [changelog of the Alta docs](${DOCS_URL}/changelog).`,
};

/** The changelog page of each space, path relative to the repository -> content. */
export function generate(root = ROOT) {
  const versions = versionsOf(read("CHANGELOG.md", root));
  const published = publishedAfter(versions[0].title, PACKAGES.map(f => read(f, root)));
  const page = (description, lead, body) => front({ title: "Changelog", type: "reference", description }) + `# Changelog\n\n${lead}\n\n${body.join("\n\n")}\n`;
  const out = {
    "docs-site/changelog.md": page("What changed for authors in the standards, the SDK, the CLI, the MCP and the docs.", LEAD.docs,
      [...published.map(v => [v.title, publishedBody(v, false)]).filter(([, b]) => b).map(([t, b]) => `## ${t}\n\n${b}`), ...versions.map(v => [`## ${v.title}`, v.lead, ...v.sections.filter(s => !APPS.includes(s.title)).map(s => `### ${s.title}\n\n${s.body}`)].filter(Boolean).join("\n\n"))]),
  };
  for (const s of PRODUCTS) {
    const own = versions.map(v => ({ ...v, body: v.sections.filter(x => x.title === s.title).map(x => x.body).join("\n\n") })).filter(v => v.body);
    const news = s.title === "Alta World" ? published.map(v => ({ title: v.title, body: publishedBody(v, true) })).filter(v => v.body) : [];
    if (!own.length && !news.length) continue;
    out[`${s.dir}/changelog.md`] = page(`What changed in ${s.title}'s formats, commands and docs.`, LEAD.app(s.title), [...news, ...own].map(v => `## ${v.title}\n\n${v.body}`));
  }
  return Object.fromEntries(Object.entries(out).map(([f, md]) => [f, relink(md, [...PRODUCTS, { id: "docs", base: "/", dir: "docs-site" }].find(s => f.startsWith(`${s.dir}/`)))]));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) writeOrCheck(generate(), process.argv.includes("--check"), "changelog", ROOT);
