// Writes the fixes the owner kept, and only those, on a new branch of the site's git folder. It works in a worktree
// of its own, so the owner's checkout and any change in progress stay as they are. A fix is written only when its text
// is found once in its file; any other fix is left out, with why. When the confirmed block site names the branch a site
// builder syncs with (Lovable, through the site's GitHub repository), the branch starts from that branch as the remote
// has it and the commit is pushed to it, never by force; else nothing is pushed. Its items.json holds one item when
// fixes were written (`synced`: sent to that branch; `branch`: on a branch of the folder), none otherwise: the step
// announce says the event for that item only.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { done, fail, fileIn, folder, freeBranch, git, inside, pushTo, readJson, siteFolder, startPoint, step, syncBranch, today, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.applied);
const picked = readJson(fileIn(input.reads.kept, "picked.json") ?? fail("picked.json is missing: the owner's choice was not kept.", "picked.json manque : le choix du propriétaire n'a pas été gardé."));
// picked.json holds the items kept ({ id, title, file? }, alta-flow-0.1 §5.4), in the order they were offered.
const kept = (picked.picked ?? []).map(x => x?.id).filter(id => typeof id === "string" && /^[a-z][a-z0-9-]{0,31}$/.test(id));
if (!kept.length) { writeJson(join(out, "applied.json"), { branch: null, pushed: null, applied: [], left: [] }); writeJson(join(out, "items.json"), { items: [] }); done("no fix kept: nothing written", "aucune correction gardée : rien n'a été écrit"); }

const first = readJson(fileIn(input.reads.target, "target.json") ?? fail("target.json is missing.", "target.json manque."));
const second = readJson(fileIn(input.reads.confirmed, "target.json") ?? fail("The confirmed target.json is missing.", "Le target.json confirmé manque."));
const site = siteFolder(second);
if (siteFolder(first) !== site) fail("The confirmed block site names another folder than the audit read: start the audit again.", "Le bloc site confirmé nomme un autre dossier que celui lu par l'audit : recommencer l'audit.");
const push = syncBranch(second);

const status = git(site, "rev-parse", "--verify", "HEAD");
if (status.code !== 0) fail("The site's git folder has no commit to start a branch from.", "Le dossier git du site n'a aucun commit d'où faire partir une branche.");
const from = startPoint(site, push);
const run = String(input.run ?? "run").replace(/[^a-z0-9-]/gi, "").slice(-8) || "run";
const branch = freeBranch(site, `alta/seo-${today()}-${run}`);
const tree = join(out, "tree");
const added = git(site, "worktree", "add", "-b", branch, tree, from);
if (added.code !== 0) fail(`git could not make the branch ${branch}: ${added.out}`, `git n'a pas pu créer la branche ${branch} : ${added.out}`);

const applied = [], left = [], changed = new Set();
let pushed = null;
const stop = (en, fr) => { git(site, "worktree", "remove", "--force", tree); git(site, "branch", "-D", branch); fail(en, fr); };
try {
  for (const id of kept) {
    const f = fileIn(input.reads.fixes, `${id}.json`);
    if (!f) { left.push({ id, why: "no fix file" }); continue; }
    const fix = readJson(f);
    if (typeof fix.find !== "string" || typeof fix.replace !== "string" || !fix.find) { left.push({ id, why: "a fix to do by hand" }); continue; }
    const file = inside(tree, fix.file);
    if (!file || !existsSync(file)) { left.push({ id, why: `no file ${fix.file}` }); continue; }
    const text = readFileSync(file, "utf8");
    const at = text.indexOf(fix.find);
    if (at < 0 || text.indexOf(fix.find, at + 1) >= 0) { left.push({ id, why: at < 0 ? "its text is no longer in the file" : "its text is in the file more than once" }); continue; }
    writeFileSync(file, text.slice(0, at) + fix.replace + text.slice(at + fix.find.length));
    changed.add(fix.file);
    applied.push({ id, file: fix.file, field: fix.field ?? null });
  }
  if (applied.length) {
    const add = git(tree, "add", "--", ...changed);
    if (add.code !== 0) stop(`git could not add the files: ${add.out}`, `git n'a pas pu ajouter les fichiers : ${add.out}`);
    const msg = `SEO fixes kept from the audit of ${today()}\n\n${applied.map(a => `- ${a.id}: ${a.file}`).join("\n")}\n`;
    const commit = git(tree, "-c", "user.name=Alta marketing", "-c", "user.email=marketing@alta.invalid", "commit", "--no-verify", "-m", msg);
    if (commit.code !== 0) stop(`git could not commit: ${commit.out}`, `git n'a pas pu faire le commit : ${commit.out}`);
    if (push) {
      const sent = pushTo(tree, push, branch);
      if (!sent.ok) { git(site, "worktree", "remove", "--force", tree); fail(`${applied.length} fixes written, not sent: ${sent.said.en}`, `${applied.length} corrections écrites, pas envoyées : ${sent.said.fr}`); }
      pushed = { branch: push, commit: sent.commit };
    }
  }
} finally {
  git(site, "worktree", "remove", "--force", tree);
}
if (!applied.length) git(site, "branch", "-D", branch);
writeJson(join(out, "applied.json"), { branch: applied.length ? branch : null, pushed, applied, left });
const where = pushed ? { en: `sent to ${pushed.branch}`, fr: `envoyées sur ${pushed.branch}` } : { en: `written on the branch ${branch}`, fr: `écrites sur la branche ${branch}` };
writeJson(join(out, "items.json"), { items: applied.length ? [{ id: pushed ? "synced" : "branch", title: `${applied.length} fixes ${where.en}`.slice(0, 120) }] : [] });
done(...(applied.length ? [`${applied.length} fixes ${where.en}${left.length ? `, ${left.length} left out` : ""}`, `${applied.length} corrections ${where.fr}${left.length ? `, ${left.length} laissées de côté` : ""}`] : [`no fix could be written (${left.length} left out)`, `aucune correction n'a pu être écrite (${left.length} laissées de côté)`]));
