#!/usr/bin/env node
// The docs audit (docs/oss/DOCS-AUDIT.md): every hand-written English page scored against the checklist the site
// follows. Run `node docs-site/scripts/audit.mjs` for the table, `--json` for the raw results. Read only.
//
// Checks (a check that does not apply to a page's type is left out of its score):
//   type      the page declares its type in its front matter
//   lead      the outcome is said first: a lead paragraph right under the title
//   meta      a description for search engines and link previews (front matter, or set from the lead by the site)
//   command   tutorials and guides show a block to copy within the first screen (the first 45 lines of text): a
//             command, or the file the guide edits
//   output    every output block is drawn from a real run (an example marker, or a page a generator writes from
//             the real command), never typed by hand
//   next      the page ends on a next step (<NextSteps> or a "Go further" / "Next" list) - not for references
//   fr        the French page exists
//   words     one word per thing (see WORDS) and no internal word
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { SITE, segments, walk } from "./lib.mjs";

/** Words the docs do not use, and the word they use instead (glossary of DOCS-AUDIT.md). */
export const WORDS = [
  [/\bfingerprint\b/i, "digest"], [/\blog ?in\b(?! ?shell)/i, "sign-in"], [/\bcatalogue\b/i, "catalog"],
  [/\bplugin\b/i, "chart or module"], [/\bmarket place\b/i, "marketplace (one word)"],
  [/\blots? [A-Z]\d?\b|\bWP-\d+|\bPLAN\b|\bGAPS?\b|\bwave \d\b/, "internal word"],
];
const TYPES_WITH_COMMAND = ["tutorial", "guide"];
/** The site sets a page's description from its lead when the front matter has none (.vitepress/config.mts). */
const META_FROM_LEAD = existsSync(join(SITE, ".vitepress/config.mts")) && readFileSync(join(SITE, ".vitepress/config.mts"), "utf8").includes("descriptionFromLead");

export function audit() {
  const pages = walk(SITE, n => n.endsWith(".md")).filter(p => !/^(scripts|public|\.vitepress|node_modules|fr|reference\/advanced)\//.test(p) && !["README.md", "GLOSSARY.md"].includes(p));
  return pages.map(p => {
    const md = readFileSync(join(SITE, p), "utf8");
    const front = /^---\n([\s\S]*?)\n---/.exec(md)?.[1] ?? "";
    const type = /\ntype: "?(\w+)"?|^type: "?(\w+)"?/.exec(front);
    const kind = type ? (type[1] ?? type[2]) : "";
    const body = md.replace(/^---[\s\S]*?---\n/, "");
    const after = body.split(/^# .*$/m)[1] ?? "";
    const firstBlock = after.split(/\n\s*\n/).map(s => s.trim()).find(Boolean) ?? "";
    const checks = {};
    checks.type = !!kind;
    // Written by a generator: a quoted type in the front matter, or the troubleshooting page (gen-troubleshooting.mjs).
    const generated = /(^|\n)type: "/.test(front) || p === "troubleshooting.md";
    checks.lead = !!firstBlock && !/^(#|<(Steps|Step|Prereqs|NextSteps|FieldTable)\b|```|\||<!--|- )/.test(firstBlock);
    checks.meta = /(^|\n)description: /.test(front) || META_FROM_LEAD;
    if (TYPES_WITH_COMMAND.includes(kind)) {
      const head = body.split("\n").slice(0, 45).join("\n");
      checks.command = /```\w|<TryIt /.test(head);
    }
    const blocks = [...md.matchAll(/(<!-- example: [^>]+ -->\n)?```text \[(Output|Sortie)[^\]]*\]/g)];
    if (blocks.length) checks.output = generated || blocks.every(m => m[1]);
    if (kind !== "reference" && kind !== "index" && kind !== "landing") checks.next = /<NextSteps|^## (Go further|Next steps?|What's next)\b/m.test(body.split("\n").slice(-40).join("\n"));
    checks.fr = existsSync(join(SITE, "fr", p));
    const prose = segments(body).map(s => s.prose ?? "").join("\n").replace(/\]\([^)]*\)/g, "]").replace(/`[^`\n]*`/g, "");
    const bad = WORDS.filter(([re]) => re.test(prose)).map(([re, use]) => `${re.exec(prose)[0]} → ${use}`);
    checks.words = bad.length === 0;
    const applied = Object.values(checks);
    return { page: p, type: kind, score: applied.filter(Boolean).length, of: applied.length, failed: Object.keys(checks).filter(k => !checks[k]), words: bad };
  });
}

if (process.argv[1]?.endsWith("audit.mjs")) {
  const rows = audit();
  if (process.argv.includes("--json")) console.log(JSON.stringify(rows, null, 2));
  else {
    console.log("| Page | Type | Score | Failed |\n|---|---|---|---|");
    for (const r of rows) console.log(`| \`${r.page}\` | ${r.type} | ${r.score}/${r.of} | ${[...r.failed.filter(f => f !== "words"), ...r.words].join(", ")} |`);
    const total = rows.reduce((a, r) => [a[0] + r.score, a[1] + r.of], [0, 0]);
    console.log(`\n${rows.length} pages, ${total[0]}/${total[1]} checks pass (${Math.round((100 * total[0]) / total[1])} %), ${rows.filter(r => r.score === r.of).length} pages full marks.`);
  }
}
