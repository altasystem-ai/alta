// What the scripts of this flow share: the step's input, files, the site's git folder, the online services.
// A flow is copied alone onto the machine, so each flow of the chart marketing-machine carries its own copy.
import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, relative, sep } from "node:path";

/** The step's input (alta.flow-step/0.1), read from standard input. */
export const step = () => JSON.parse(readFileSync(0, "utf8"));

export const readJson = file => JSON.parse(readFileSync(file, "utf8"));
export function writeJson(file, value) { writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`); }
export function folder(path) { mkdirSync(path, { recursive: true }); return path; }

/** Ends the step with a failure, its reason on the last line. */
export function fail(why) {
  process.stdout.write(`${why}\n`);
  process.exit(1);
}

/** Ends the step with a short note shown to people. */
export function done(note) {
  process.stdout.write(`${JSON.stringify({ note: String(note).slice(0, 300) })}\n`);
  process.exit(0);
}

/** The first file of a folder a step wrote, by name, or undefined. */
export function fileIn(dir, name) {
  const p = dir ? join(dir, name) : "";
  return p && existsSync(p) ? p : undefined;
}

/**
 * Runs git with a constant argv (never a shell); returns { code, out }. Its environment holds only what git needs to
 * find the owner's own credentials for a push (the home's credential helper, the SSH agent); it never asks a question.
 */
export function git(dir, ...args) {
  const env = { PATH: process.env.PATH, HOME: process.env.HOME, LANG: "C", GIT_TERMINAL_PROMPT: "0", GIT_SSH_COMMAND: "ssh -o BatchMode=yes" };
  if (process.env.SSH_AUTH_SOCK) env.SSH_AUTH_SOCK = process.env.SSH_AUTH_SOCK;
  const r = spawnSync("git", ["-C", dir, ...args], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024, env });
  if (r.error) return { code: 127, out: `git did not start (${r.error.code ?? r.error.message})` };
  return { code: r.status ?? 1, out: `${r.stdout ?? ""}${r.stderr ?? ""}`.trim() };
}

/**
 * The site's git folder named in target.json, checked: an absolute path in the owner's home, a folder that is the top
 * of a git work tree, not a hidden folder of the home (.ssh, .config, …). Returns its real path, or fails the step.
 */
export function siteFolder(target) {
  const raw = target?.folder;
  if (typeof raw !== "string" || !raw.trim()) fail("The block site gives no git folder for the site: write its path there, then start again.");
  const given = raw.trim().replace(/^~(?=\/|$)/, homedir());
  if (!isAbsolute(given)) fail(`The site's folder must be an absolute path: ${given}`);
  let real;
  try { real = realpathSync(given); } catch { fail(`The site's folder does not exist: ${given}`); }
  if (!statSync(real).isDirectory()) fail(`The site's folder is not a folder: ${given}`);
  const home = realpathSync(homedir());
  const rel = relative(home, real);
  if (!rel || rel.startsWith("..") || isAbsolute(rel)) fail(`The site's folder must be inside the home folder: ${given}`);
  if (rel.split(sep)[0].startsWith(".")) fail(`The site's folder is in a hidden folder of the home: ${given}`);
  const top = git(real, "rev-parse", "--show-toplevel");
  if (top.code !== 0) fail(`The site's folder is not a git folder: ${given}`);
  if (realpathSync(top.out.split("\n").pop()) !== real) fail(`The site's folder must be the top of its git folder: ${top.out}`);
  return real;
}

/**
 * The branch the site's builder syncs with its git repository (Lovable: Project settings, Git, usually main), named by
 * `push` in target.json, or undefined when the site is a folder only. A name that is not a plain branch fails the step.
 */
export function syncBranch(target) {
  const b = typeof target?.push === "string" ? target.push.trim() : "";
  if (!b) return undefined;
  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]{0,99}$/.test(b) || b.includes("..") || b.includes("//") || b.endsWith("/") || b.endsWith(".lock"))
    fail(`The synced branch named in the block site is not a branch name: ${b}`);
  return b;
}

/** Where a new branch starts: the synced branch as the site's remote `origin` has it now, else the checkout's HEAD. */
export function startPoint(site, push) {
  if (!push) return "HEAD";
  const got = git(site, "fetch", "--no-tags", "origin", `refs/heads/${push}`);
  if (got.code !== 0) fail(`git could not read the branch ${push} of the site's remote origin: ${got.out}`);
  const head = git(site, "rev-parse", "--verify", "FETCH_HEAD^{commit}");
  if (head.code !== 0) fail(`The branch ${push} of the site's remote origin has no commit.`);
  return head.out.split("\n").pop();
}

/** A branch name the site does not have yet: the name, else name-2, name-3… (a step taken up again keeps the first one's work). */
export function freeBranch(site, name) {
  let free = name;
  for (let i = 2; git(site, "rev-parse", "--verify", "--quiet", `refs/heads/${free}`).code === 0; i++) free = `${name}-${i}`;
  return free;
}

/**
 * Sends the commit of a work tree to the synced branch of the remote origin, never by force: when the branch moved in
 * the meantime, the remote refuses it and the step fails, the commit kept on its local branch. Returns the commit.
 */
export function pushTo(tree, push, local) {
  const sent = git(tree, "push", "--no-verify", "origin", `HEAD:refs/heads/${push}`);
  const commit = git(tree, "rev-parse", "HEAD").out.split("\n").pop();
  if (sent.code !== 0) return { ok: false, commit, why: `the remote refused the push to ${push}, the commit stays on the branch ${local}: ${sent.out.split("\n").slice(-2).join(" ").slice(0, 200)}` };
  return { ok: true, commit };
}

/**
 * A relative path inside a folder, or undefined when it would leave it: by `..`, through a link on the way, or into
 * git's own files.
 */
export function inside(root, rel) {
  if (typeof rel !== "string" || !rel || isAbsolute(rel) || rel.split(/[\\/]/).some(x => x === ".." || x.toLowerCase() === ".git")) return undefined;
  const p = join(root, rel);
  const r = relative(root, p);
  if (!r || r.startsWith("..") || isAbsolute(r)) return undefined;
  // The nearest part of the path that is there must still be in the folder, once its links are followed.
  let at = p;
  while (!lstatSync(at, { throwIfNoEntry: false })) at = dirname(at);
  try {
    const top = realpathSync(root), real = realpathSync(at);
    return real === top || real.startsWith(top + sep) ? p : undefined;
  } catch { return undefined; }
}

/** The secret of the step's service, from its environment; the step fails when it is missing. Never printed. */
export function secret(name) {
  const v = process.env[name];
  if (!v) fail(`The secret ${name} is not set: add it where the flows' secrets are kept.`);
  return v;
}

/** One call to an online service: JSON in, JSON out, 60 s at most. A secret never appears in what is printed. */
export async function call(url, { method = "GET", headers = {}, body, form } = {}) {
  const init = { method, headers: { accept: "application/json", ...headers }, signal: AbortSignal.timeout(60_000) };
  if (form) { init.body = new URLSearchParams(form); }
  else if (body !== undefined) { init.body = JSON.stringify(body); init.headers["content-type"] = "application/json"; }
  let res;
  try { res = await fetch(url, init); } catch (e) { return { ok: false, status: 0, error: `no answer from ${new URL(url).host} (${e.name})` }; }
  let data;
  try { data = await res.json(); } catch { data = undefined; }
  if (!res.ok) {
    const msg = data?.error?.message ?? data?.error?.error_user_msg ?? data?.message ?? res.statusText;
    return { ok: false, status: res.status, error: `${new URL(url).host} answered ${res.status}: ${String(msg).slice(0, 200)}`, data };
  }
  return { ok: true, status: res.status, data };
}

/** Today, as YYYY-MM-DD in UTC. */
export const today = () => new Date().toISOString().slice(0, 10);
