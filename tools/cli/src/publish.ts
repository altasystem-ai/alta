// `alta publish <dir>`: wave 1 sends NOTHING. It checks the content, that it lives in a clean git repository whose
// commit is already pushed (as far as the local remote-tracking branches know: alta never fetches), and prints what the
// import needs: the https address, the full commit, the tree digest of the folder at that commit, and the next steps.
// Only local, read-only git commands are run (listed in GIT_READ_ONLY); there is no network code in this file.

import { spawnSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { treeDigest, type PackFile } from "../../../packages/sdk/src/index";
import { readTree } from "../../../packages/sdk/src/node";
import { check, type CheckReport } from "./check";

/** The only git subcommands publish runs: all local and read-only. */
export const GIT_READ_ONLY = ["rev-parse", "status", "ls-files", "branch", "remote", "describe"] as const;
export type Git = (args: string[], cwd: string) => { code: number; out: string };

export const realGit: Git = (args, cwd) => {
  if (!(GIT_READ_ONLY as readonly string[]).includes(args[0])) throw new Error(`publish: git ${args[0]} is not allowed`);
  const r = spawnSync(process.env.ALTA_GIT ?? "git", args, {
    cwd, encoding: "utf8", timeout: 15000,
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_OPTIONAL_LOCKS: "0", GIT_SSH_COMMAND: "false", GIT_ASKPASS: "false" },
  });
  return { code: r.status ?? 1, out: String(r.stdout ?? "").trim() };
};

export interface PublishReport {
  schema: "alta.publish/1";
  ok: boolean;
  sent: false;
  problems: string[];
  check?: CheckReport;
  repo?: string;
  path?: string;
  remote?: string;
  commit?: string;
  ref?: string;
  pushed?: boolean;
  source?: { git: string; ref?: string; commit: string; sha256: string };
  /** The file a charts repository needs to list the chart (sources/<id>.json, docs/standards/alta-index-0.1.md §10). */
  pointer?: { file: string; content: { git: string; commit: string; ref?: string; path?: string; sha256: string } };
  steps: string[];
}

/** An https address for a remote (git@host:owner/repo becomes https://host/owner/repo). */
export function httpsOf(remote: string): string | undefined {
  const ssh = /^(?:ssh:\/\/)?git@([^:/]+)[:/](.+?)$/.exec(remote);
  const url = ssh ? `https://${ssh[1]}/${ssh[2]}` : remote;
  if (!/^https:\/\/[a-z0-9.-]+(:\d+)?\/\S+$/i.test(url)) return undefined;
  return /@/.test(url.split("/")[2] ?? "") ? undefined : url;
}

export async function publish(dir: string, opts: { cwd?: string; git?: Git } = {}): Promise<PublishReport> {
  const cwd = opts.cwd ?? process.cwd();
  const git = opts.git ?? realGit;
  const abs = resolve(cwd, dir);
  const r: PublishReport = { schema: "alta.publish/1", ok: false, sent: false, problems: [], steps: [] };
  r.check = await check([abs], { cwd });
  if (!r.check.ok) r.problems.push("the content does not pass `alta lint`");
  const top = git(["rev-parse", "--show-toplevel"], abs);
  if (top.code !== 0) { r.problems.push(`${dir} is not in a git repository`); return finish(r); }
  r.repo = top.out;
  r.path = relative(top.out, abs) || ".";
  const status = git(["status", "--porcelain"], top.out);
  if (status.code !== 0 || status.out) r.problems.push("the repository has uncommitted changes: commit them first");
  const head = git(["rev-parse", "HEAD"], top.out);
  if (!/^[0-9a-f]{40}$/.test(head.out)) { r.problems.push("no commit yet"); return finish(r); }
  r.commit = head.out;
  const tag = git(["describe", "--tags", "--exact-match", "HEAD"], top.out);
  if (tag.code === 0 && /^[A-Za-z0-9._/-]{1,100}$/.test(tag.out)) r.ref = tag.out;
  const remotes = git(["branch", "-r", "--contains", "HEAD"], top.out);
  r.pushed = remotes.code === 0 && remotes.out.split("\n").some(l => l.trim() && !l.includes("->"));
  if (!r.pushed) r.problems.push("this commit is not on any remote branch yet (as last fetched): push it first");
  const remoteName = remotes.out.split("\n").map(l => l.trim()).find(l => l && !l.includes("->"))?.split("/")[0] ?? "origin";
  const url = git(["remote", "get-url", remoteName], top.out);
  // What is said and pasted never holds the user name and the password (a token) of the address.
  r.remote = url.code === 0 ? url.out.replace(/^([a-z][a-z0-9+.-]*:\/\/)[^/@]*@/i, (m, scheme) => (/^ssh:/i.test(m) && !m.slice(6, -1).includes(":") ? m : scheme)) : undefined;
  const https = url.code === 0 ? httpsOf(url.out) : undefined;
  if (!https) r.problems.push(r.remote ? `the remote ${r.remote} has no https address the import can clone without credentials` : "no remote");
  // The tree digest of the folder as `alta package` and the import read a clone of the commit: the files git tracks
  // there (one git ignores is not in the clone), a link followed, without what a pack leaves out.
  const tracked = new Set(git(["ls-files", "-z", "--", "."], abs).out.split("\0").filter(Boolean));
  const root = realpathSync(abs);
  const inClone = (p: string) => tracked.has(p) || tracked.has(relative(root, realpathSync(join(abs, p))).split(sep).join("/"));
  const files: PackFile[] = readTree(abs).filter(f => inClone(f.path));
  if (!files.length) r.problems.push("no tracked file in the folder");
  // The registry checks a commit out without following links: its digest would be another one.
  const links = git(["ls-files", "-s", "--", "."], abs).out.split("\n").filter(l => l.startsWith("120000 ")).map(l => l.split("\t")[1]);
  if (links.length) r.problems.push(`a link in the folder (${links.slice(0, 3).join(", ")}): put the file itself, a charts repository takes no link`);
  if (https && r.commit && files.length) r.source = { git: https, ...(r.ref ? { ref: r.ref } : {}), commit: r.commit, sha256: treeDigest(files) };
  if (r.source) {
    let id = "";
    try { id = String(JSON.parse(readFileSync(join(abs, "chart.json"), "utf8")).id ?? ""); } catch { /* not a chart: no pointer */ }
    if (/^[a-z][a-z0-9-]{1,40}$/.test(id)) r.pointer = { file: `sources/${id}.json`, content: { git: r.source.git, commit: r.source.commit, ...(r.ref ? { ref: r.ref } : {}), ...(r.path && r.path !== "." ? { path: r.path } : {}), sha256: r.source.sha256 } };
  }
  return finish(r);
}

function finish(r: PublishReport): PublishReport {
  r.ok = r.problems.length === 0;
  r.steps = r.ok ? [
    "Nothing was sent: publishing is a dry run in this version.",
    `Put this source in your chart.json (origin "community")${r.path && r.path !== "." ? `; the content is in the folder ${r.path} of the repository` : ""}, commit and push.`,
    "When the store imports it, it clones this commit, recomputes the tree digest and refuses any difference.",
    r.pointer
      ? `To list it in a charts repository, open a pull request there that adds ${r.pointer.file} with the pointer above; its review builds the index entry (see https://docs.altasystem.ai/reference/advanced/specs/alta-index-0.1).`
      : "To list it in a charts repository, add a pointer sources/<id>.json there (see https://docs.altasystem.ai/reference/advanced/specs/alta-index-0.1).",
  ] : ["Nothing was sent. Fix the problems above, then run `alta publish` again."];
  return r;
}

export function formatPublish(r: PublishReport): string {
  const lines = [r.ok ? "ready to publish (dry run: nothing sent)" : "not ready (dry run: nothing sent)"];
  for (const p of r.problems) lines.push(`  problem: ${p}`);
  if (r.repo) lines.push(`  repository: ${r.repo}${r.path && r.path !== "." ? ` (folder ${r.path})` : ""}`);
  if (r.remote) lines.push(`  remote: ${r.remote}`);
  if (r.commit) lines.push(`  commit: ${r.commit}${r.pushed ? " (pushed)" : ""}`);
  if (r.source) lines.push("  source:", ...JSON.stringify(r.source, null, 2).split("\n").map(l => `    ${l}`));
  if (r.pointer) lines.push(`  pointer for a charts repository (${r.pointer.file}):`, ...JSON.stringify(r.pointer.content, null, 2).split("\n").map(l => `    ${l}`));
  lines.push(...r.steps.map((s, i) => `  ${i + 1}. ${s}`));
  return lines.join("\n");
}
