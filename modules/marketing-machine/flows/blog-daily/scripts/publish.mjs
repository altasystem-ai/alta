// Writes the articles the owner kept, and only those, into the articles folder of the site's git folder, on a new
// branch made in a worktree of its own (the owner's checkout stays as it is). The header's `draft: true` becomes
// `draft: false`. It never pushes and never overwrites an article already there.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { done, fail, fileIn, folder, git, inside, readJson, siteFolder, step, today, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.published);
const picked = readJson(fileIn(input.reads.kept, "picked.json") ?? fail("picked.json is missing: the owner's choice was not kept."));
// picked.json holds the items kept ({ id, title, file? }, alta-flow-0.1 §5.4), in the order they were offered.
const kept = (picked.picked ?? []).map(x => x?.id).filter(id => typeof id === "string" && /^[a-z][a-z0-9-]{0,31}$/.test(id));
if (!kept.length) { writeJson(join(out, "published.json"), { branch: null, written: [], left: [] }); done("no article kept: nothing written"); }

const target = readJson(fileIn(input.reads.target, "target.json") ?? fail("target.json is missing."));
const site = siteFolder(target);
const articles = typeof target.articles === "string" && target.articles.trim() ? target.articles.trim().replace(/^\/+|\/+$/g, "") : "";
if (!articles || !inside(site, articles)) fail("The block site names no articles folder inside the site's git folder.");

const run = String(input.run ?? "run").replace(/[^a-z0-9-]/gi, "").slice(-8) || "run";
const branch = `alta/articles-${today()}-${run}`;
const tree = join(out, "tree");
const added = git(site, "worktree", "add", "-b", branch, tree, "HEAD");
if (added.code !== 0) fail(`git could not make the branch ${branch}: ${added.out}`);
const stop = why => { git(site, "worktree", "remove", "--force", tree); git(site, "branch", "-D", branch); fail(why); };

const written = [], left = [];
try {
  for (const id of kept) {
    const from = fileIn(input.reads.drafts, `${id}.md`);
    if (!from) { left.push({ id, why: "no draft file" }); continue; }
    const rel = `${articles}/${id}.md`;
    const to = inside(tree, rel);
    if (!to) { left.push({ id, why: "not a name the articles folder can hold" }); continue; }
    if (existsSync(to)) { left.push({ id, why: `${rel} is already there` }); continue; }
    folder(dirname(to));
    writeFileSync(to, readFileSync(from, "utf8").replace(/^(---[\s\S]*?)\bdraft:\s*true\b/, "$1draft: false"));
    written.push({ id, file: rel });
  }
  if (written.length) {
    const add = git(tree, "add", "--", ...written.map(w => w.file));
    if (add.code !== 0) stop(`git could not add the articles: ${add.out}`);
    const msg = `Blog articles kept in the review of ${today()}\n\n${written.map(w => `- ${w.file}`).join("\n")}\n`;
    const commit = git(tree, "-c", "user.name=Alta marketing", "-c", "user.email=marketing@alta.invalid", "commit", "--no-verify", "-m", msg);
    if (commit.code !== 0) stop(`git could not commit: ${commit.out}`);
  }
} finally {
  git(site, "worktree", "remove", "--force", tree);
}
if (!written.length) git(site, "branch", "-D", branch);
writeJson(join(out, "published.json"), { branch: written.length ? branch : null, written, left });
done(written.length ? `${written.length} articles on the branch ${branch}${left.length ? `, ${left.length} left out` : ""}` : `no article could be written (${left.length} left out)`);
