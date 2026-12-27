// Writes the articles the owner kept, and only those, into the articles folder of the site's git folder, on a new
// branch made in a worktree of its own (the owner's checkout stays as it is). The header's `draft: true` becomes
// `draft: false`. An article written in several languages is one item: `<id>.md` and each `<id>.<lang>.md` of the
// drafts go together, as `<id>.md` and `<id>-<lang>.md`. It never overwrites an article already there. When the block site names the branch a site builder
// syncs with (Lovable, through the site's GitHub repository), the branch starts from that branch as the remote has it
// and the commit is pushed to it, never by force; else nothing is pushed. Its items.json holds one item when articles were
// written (`synced`: sent to that branch; `branch`: on a branch of the folder), none otherwise: the step announce says
// the event for that item only.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { done, fail, fileIn, folder, freeBranch, git, inside, pushTo, readJson, siteFolder, startPoint, step, syncBranch, today, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.published);
const picked = readJson(fileIn(input.reads.kept, "picked.json") ?? fail("picked.json is missing: the owner's choice was not kept.", "picked.json manque : le choix du propriétaire n'a pas été gardé."));
// picked.json holds the items kept ({ id, title, file? }, alta-flow-0.1 §5.4), in the order they were offered.
const kept = (picked.picked ?? []).map(x => x?.id).filter(id => typeof id === "string" && /^[a-z][a-z0-9-]{0,31}$/.test(id));
if (!kept.length) { writeJson(join(out, "published.json"), { branch: null, pushed: null, written: [], left: [] }); writeJson(join(out, "items.json"), { items: [] }); done("no article kept: nothing written", "aucun article gardé : rien n'a été écrit"); }

const target = readJson(fileIn(input.reads.target, "target.json") ?? fail("target.json is missing.", "target.json manque."));
const site = siteFolder(target);
const articles = typeof target.articles === "string" && target.articles.trim() ? target.articles.trim().replace(/^\/+|\/+$/g, "") : "";
if (!articles || !inside(site, articles)) fail("The block site names no articles folder inside the site's git folder.", "Le bloc site ne nomme aucun dossier d'articles dans le dossier git du site.");
const push = syncBranch(target);
const from = startPoint(site, push);

const run = String(input.run ?? "run").replace(/[^a-z0-9-]/gi, "").slice(-8) || "run";
const branch = freeBranch(site, `alta/articles-${today()}-${run}`);
const tree = join(out, "tree");
const added = git(site, "worktree", "add", "-b", branch, tree, from);
if (added.code !== 0) fail(`git could not make the branch ${branch}: ${added.out}`, `git n'a pas pu créer la branche ${branch} : ${added.out}`);
const stop = (en, fr) => { git(site, "worktree", "remove", "--force", tree); git(site, "branch", "-D", branch); fail(en, fr); };

const written = [], left = [];
/** An article written in several languages is one article. */
const count = () => { const n = new Set(written.map(w => w.id)).size; return `${n} article${n === 1 ? "" : "s"}`; };
let pushed = null;
try {
  for (const id of kept) {
    const from = fileIn(input.reads.drafts, `${id}.md`);
    if (!from) { left.push({ id, why: "no draft file" }); continue; }
    // The article and its other languages: all of them are written, or none.
    const others = readdirSync(dirname(from)).filter(n => n.startsWith(`${id}.`) && /^\.[a-z]{2}\.md$/.test(n.slice(id.length))).sort();
    const files = [{ from, rel: `${articles}/${id}.md` }, ...others.map(n => ({ from: join(dirname(from), n), rel: `${articles}/${id}-${n.slice(id.length + 1, -3)}.md` }))];
    if (files.some(f => !inside(tree, f.rel))) { left.push({ id, why: "not a name the articles folder can hold" }); continue; }
    const there = files.find(f => existsSync(inside(tree, f.rel)));
    if (there) { left.push({ id, why: `${there.rel} is already there` }); continue; }
    for (const f of files) {
      const to = inside(tree, f.rel);
      folder(dirname(to));
      writeFileSync(to, readFileSync(f.from, "utf8").replace(/^(---[\s\S]*?)\bdraft:\s*true\b/, "$1draft: false"));
      written.push({ id, file: f.rel });
    }
  }
  if (written.length) {
    const add = git(tree, "add", "--", ...written.map(w => w.file));
    if (add.code !== 0) stop(`git could not add the articles: ${add.out}`, `git n'a pas pu ajouter les articles : ${add.out}`);
    const msg = `Blog articles kept in the review of ${today()}\n\n${written.map(w => `- ${w.file}`).join("\n")}\n`;
    const commit = git(tree, "-c", "user.name=Alta marketing", "-c", "user.email=marketing@alta.invalid", "commit", "--no-verify", "-m", msg);
    if (commit.code !== 0) stop(`git could not commit: ${commit.out}`, `git n'a pas pu faire le commit : ${commit.out}`);
    if (push) {
      const sent = pushTo(tree, push, branch);
      if (!sent.ok) { git(site, "worktree", "remove", "--force", tree); fail(`${count()} written, not sent: ${sent.said.en}`, `${count()} écrits, pas envoyés : ${sent.said.fr}`); }
      pushed = { branch: push, commit: sent.commit };
    }
  }
} finally {
  git(site, "worktree", "remove", "--force", tree);
}
if (!written.length) git(site, "branch", "-D", branch);
writeJson(join(out, "published.json"), { branch: written.length ? branch : null, pushed, written, left });
const where = pushed ? { en: `sent to ${pushed.branch}`, fr: `envoyés sur ${pushed.branch}` } : { en: `on the branch ${branch}`, fr: `sur la branche ${branch}` };
writeJson(join(out, "items.json"), { items: written.length ? [{ id: pushed ? "synced" : "branch", title: `${count()} ${where.en}`.slice(0, 120) }] : [] });
done(...(written.length ? [`${count()} ${where.en}${left.length ? `, ${left.length} left out` : ""}`, `${count()} ${where.fr}${left.length ? `, ${left.length} laissés de côté` : ""}`] : [`no article could be written (${left.length} left out)`, `aucun article n'a pu être écrit (${left.length} laissés de côté)`]));
