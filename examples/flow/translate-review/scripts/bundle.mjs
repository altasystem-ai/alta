// Gathers every language's draft into result/<language>.md.
import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
const step = JSON.parse(readFileSync(0, "utf8"));
const drafts = step.reads.draft;
for (const [lang, dir] of Object.entries(drafts)) {
  const src = join(dir, "text.md");
  if (!existsSync(src)) { console.error(`no draft for ${lang}`); process.exit(1); }
  copyFileSync(src, join(step.writes.result, `${lang}.md`));
}
console.log(JSON.stringify({ note: `${Object.keys(drafts).length} languages` }));
