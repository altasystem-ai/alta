#!/usr/bin/env node
// scripts/ci/check-workflows.mjs: the repository's own rules for its GitHub workflows, CODEOWNERS and labels.
//
// usage: node scripts/ci/check-workflows.mjs [repo-root]     exit 0 = every rule holds; 1 = the list of breaks
// Runs in the "workflows" lane of .github/workflows/ci.yml and in tests/ci-workflows.test.ts. actionlint and zizmor
// check GitHub's own rules and common attacks; this file checks what is specific to this repository:
//   R1  top-level permissions exist and are "{}" or "contents: read"
//   R2  a workflow a pull request can start (pull_request, pull_request_review, merge_group) uses no secret other
//       than GITHUB_TOKEN and asks for no write scope
//   R3  a workflow on pull_request_target or issue_comment checks out no pull-request head, runs no npm/npx/node/
//       yarn/pnpm or repository script, and only one job may write
//   R4  every "uses:" is pinned to a 40-hex commit with the tag in a comment
//   R5  ci.yml runs on merge_group and cancels superseded runs: a pull request's group is its own, a push to main's is
//       the branch (a newer commit of main cancels the older run), any other event's is the run's own (github.run_id)
//   R6  release.yml publishes only on a push to main, through OIDC (id-token: write), with provenance and no npm token;
//       ai-review.yml is guarded by vars.AI_REVIEW_ENABLED
//   R7  no ${{ github.event.* }} or ${{ github.head_ref }} inside a run script (pass them through env)
//   R8  in a workflow a pull request can start, every actions/checkout sets persist-credentials: false
//   R9  every job has timeout-minutes
//   R10 every job that does not wait on another is switched off on a private repository or by a variable
//   R11 secrets: only GITHUB_TOKEN anywhere, ANTHROPIC_API_KEY in ai-review.yml, and the two Cloudflare secrets
//       (CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID) in the deploy workflows docs-deploy.yml and index.yml
//   R12 .github/security-paths.yml, the "security-sensitive" globs of .github/labeler.yml and CODEOWNERS agree;
//       CODEOWNERS names every top-level folder
//   R13 a self-hosted runner is named only in ci.yml, by a job that sends a fork's pull request to a GitHub-hosted
//       runner (head.repo.full_name == github.repository in its runs-on) and that ci-ok does not wait on
//   R14 the live run on a real runtime (scripts/ci/live-openclaw.sh) is only in ci.yml, on the self-hosted runner, in a
//       job that runs only on schedule or workflow_dispatch (never a pull request or the merge queue)

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseYaml } from "./yaml-lite.mjs";

const PR_EVENTS = ["pull_request", "pull_request_review", "merge_group"];
const TARGET_EVENTS = ["pull_request_target", "issue_comment"];
const WRITE = (p) => p && typeof p === "object" && Object.values(p).some((v) => v === "write");

export function loadWorkflows(root) {
  const dir = join(root, ".github", "workflows");
  return readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)).sort().map((file) => {
    const text = readFileSync(join(dir, file), "utf8");
    return { file, text, doc: parseYaml(text, `.github/workflows/${file}`) };
  });
}

export function triggers(doc) {
  const on = doc.on;
  if (typeof on === "string") return [on];
  if (Array.isArray(on)) return on;
  return Object.keys(on ?? {});
}

function steps(job) { return Array.isArray(job.steps) ? job.steps : []; }
function isCheckout(step) { return typeof step.uses === "string" && step.uses.startsWith("actions/checkout@"); }

export function checkWorkflow({ file, text, doc }) {
  const out = [];
  const err = (rule, msg) => out.push({ file, rule, msg });
  const on = triggers(doc);
  const jobs = Object.entries(doc.jobs ?? {});
  const fromPR = on.some((t) => PR_EVENTS.includes(t));
  const fromTarget = on.some((t) => TARGET_EVENTS.includes(t));

  // R1
  const perms = doc.permissions;
  const okTop = perms && typeof perms === "object" && (Object.keys(perms).length === 0 ||
    (Object.keys(perms).length === 1 && perms.contents === "read"));
  if (!okTop) err("R1", `top-level permissions must be {} or { contents: read }, got ${JSON.stringify(perms)}`);

  // R2
  if (fromPR) {
    for (const m of text.matchAll(/secrets\.([A-Za-z0-9_]+)/g)) if (m[1] !== "GITHUB_TOKEN") err("R2", `a pull request can start this workflow: secrets.${m[1]} is not allowed`);
    for (const [id, job] of jobs) if (WRITE(job.permissions)) err("R2", `job ${id} asks for a write scope in a workflow a pull request can start`);
    if (WRITE(perms)) err("R2", "write scope at the top level");
  }

  // R3
  if (fromTarget) {
    const writers = jobs.filter(([, j]) => WRITE(j.permissions)).map(([id]) => id);
    if (writers.length > 1) err("R3", `only one job may write, found ${writers.join(", ")}`);
    for (const [id, job] of jobs) {
      for (const s of steps(job)) {
        if (isCheckout(s)) {
          const ref = String(s.with?.ref ?? "");
          if (/head/i.test(ref) || /merge/i.test(ref)) err("R3", `job ${id} checks out the pull request's code (ref: ${ref})`);
          if (!s.with?.["sparse-checkout"]) err("R3", `job ${id}: a checkout under ${on.join("/")} must be limited with sparse-checkout`);
        }
        if (typeof s.run === "string" && /(^|[\s;&|(])(npm|npx|node|yarn|pnpm|bun|deno|python3?|make)(\s|$)|(^|[\s;&|(])(\.\/|bash\s+\S+\.sh|sh\s+\S+\.sh|zsh\s+\S+)/m.test(s.run)) {
          err("R3", `job ${id} runs a package manager, an interpreter or a repository script under ${on.join("/")}`);
        }
      }
    }
  }

  // R4
  text.split("\n").forEach((line, n) => {
    const m = line.match(/^\s*(?:-\s+)?uses:\s*(\S+)(.*)$/);
    if (!m) return;
    const ref = m[1].replace(/^["']|["']$/g, "");
    if (ref.startsWith("./")) return;
    if (ref.startsWith("docker://")) { if (!/@sha256:[0-9a-f]{64}$/.test(ref)) err("R4", `line ${n + 1}: docker image not pinned by digest`); return; }
    if (!/@[0-9a-f]{40}$/.test(ref)) err("R4", `line ${n + 1}: ${ref} is not pinned to a 40-hex commit`);
    else if (!/#\s*v?\d+(\.\d+)*/.test(m[2])) err("R4", `line ${n + 1}: ${ref} has no tag comment (# vX.Y.Z)`);
  });

  // R5
  if (file === "ci.yml") {
    if (!on.includes("merge_group")) err("R5", "ci.yml must run on merge_group");
    const c = doc.concurrency;
    if (!c || typeof c !== "object" || !c.group || !c["cancel-in-progress"]) err("R5", "ci.yml needs a concurrency group that cancels superseded runs");
    else if (!/github\.run_id/.test(String(c.group)) || !/pull_request/.test(String(c.group)) || !/github\.ref/.test(String(c.group))) {
      err("R5", "ci.yml's concurrency group must be the pull request's for a pull request, the branch for a push, else the run's own (github.run_id)");
    }
  }

  // R6
  if (file === "release.yml") {
    const rel = doc.jobs?.release;
    if (!rel) err("R6", "release.yml has no release job");
    else {
      if (JSON.stringify(doc.on) !== JSON.stringify({ push: { branches: ["main"] } })) err("R6", "release.yml must run only on a push to main");
      if (rel.permissions?.["id-token"] !== "write") err("R6", "the release job must publish through OIDC (id-token: write)");
      if (/NPM_TOKEN|NODE_AUTH_TOKEN/.test(text)) err("R6", "no npm token: trusted publishing only");
      if (!/provenance/i.test(JSON.stringify(rel))) err("R6", "the release job must publish with provenance");
    }
  }
  if (file === "ai-review.yml") {
    for (const [id, job] of jobs) if (!/vars\.AI_REVIEW_ENABLED == 'true'/.test(String(job.if ?? ""))) err("R6", `job ${id} must be guarded by vars.AI_REVIEW_ENABLED == 'true'`);
  }

  // R7
  for (const [id, job] of jobs) for (const s of steps(job)) {
    if (typeof s.run === "string" && /\$\{\{[^}]*(github\.event\.|github\.head_ref)/.test(s.run)) err("R7", `job ${id}: event data in a run script; pass it through env`);
  }

  // R8
  if (fromPR || fromTarget) for (const [id, job] of jobs) for (const s of steps(job)) {
    if (isCheckout(s) && s.with?.["persist-credentials"] !== false) err("R8", `job ${id}: actions/checkout must set persist-credentials: false`);
  }

  // R9 and R10
  for (const [id, job] of jobs) {
    if (job["timeout-minutes"] === undefined) err("R9", `job ${id} has no timeout-minutes`);
    if (job.needs === undefined) {
      const cond = job.if;
      const gated = cond === false || /github\.event\.repository\.private|vars\.[A-Z_]+_ENABLED/.test(String(cond ?? ""));
      if (!gated) err("R10", `job ${id} would run on the private repository: gate it on github.event.repository.private (or a *_ENABLED variable)`);
    }
  }

  // R13
  for (const [id, job] of jobs) {
    const runsOn = JSON.stringify(job["runs-on"] ?? "");
    if (!/self-hosted|alta-mini/.test(runsOn)) continue;
    if (file !== "ci.yml") { err("R13", `job ${id}: a self-hosted runner is allowed only in ci.yml`); continue; }
    if (!/github\.event_name != 'pull_request' \|\| github\.event\.pull_request\.head\.repo\.full_name == github\.repository/.test(runsOn)) {
      err("R13", `job ${id}: runs-on must keep a fork's pull request off the self-hosted runner (head.repo.full_name == github.repository)`);
    }
    const okNeeds = doc.jobs?.["ci-ok"]?.needs;
    if (Array.isArray(okNeeds) && okNeeds.includes(id)) err("R13", `job ${id} runs on the self-hosted runner: ci-ok must not wait on it`);
  }

  // R14
  for (const [id, job] of jobs) {
    if (!steps(job).some((st) => typeof st.run === "string" && st.run.includes("scripts/ci/live-openclaw.sh"))) continue;
    if (file !== "ci.yml") { err("R14", `job ${id}: the live run is allowed only in ci.yml`); continue; }
    if (!/alta-mini/.test(JSON.stringify(job["runs-on"] ?? ""))) err("R14", `job ${id}: the live run goes on the self-hosted Mac (alta-mini)`);
    const cond = String(job.if ?? "").replace(/\s+/g, " ");
    if (cond !== "${{ github.event_name == 'schedule' || github.event_name == 'workflow_dispatch' }}") {
      err("R14", `job ${id}: the live run must run only on schedule or workflow_dispatch`);
    }
  }

  // R11
  for (const m of text.matchAll(/secrets\.([A-Za-z0-9_]+)/g)) {
    if (m[1] === "GITHUB_TOKEN") continue;
    if (m[1] === "ANTHROPIC_API_KEY" && file === "ai-review.yml") continue;
    if (["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID"].includes(m[1]) && ["docs-deploy.yml", "index.yml"].includes(file)) continue;
    err("R11", `secrets.${m[1]} is not on the list (GITHUB_TOKEN everywhere, ANTHROPIC_API_KEY in ai-review.yml, the Cloudflare secrets in docs-deploy.yml and index.yml)`);
  }
  return out;
}

function topLevelFolders(root) {
  let names;
  try {
    names = execFileSync("git", ["ls-files"], { cwd: root, encoding: "utf8", maxBuffer: 64 << 20 }).split("\n").filter((p) => p.includes("/")).map((p) => p.split("/")[0]);
  } catch {
    names = readdirSync(root).filter((n) => statSync(join(root, n)).isDirectory() && n !== "node_modules");
  }
  return [...new Set(names)].filter((n) => !n.startsWith(".") || n === ".changeset").sort();
}

export function checkOwnership(root) {
  const out = [];
  const err = (rule, msg) => out.push({ file: "CODEOWNERS / labeler.yml / security-paths.yml", rule, msg });
  const sec = parseYaml(readFileSync(join(root, ".github", "security-paths.yml"), "utf8"), "security-paths.yml").paths ?? [];
  const labeler = parseYaml(readFileSync(join(root, ".github", "labeler.yml"), "utf8"), "labeler.yml");
  const globs = (labeler["security-sensitive"] ?? []).flatMap((e) => e["changed-files"] ?? []).flatMap((c) => c["any-glob-to-any-file"] ?? []);
  const a = [...sec].sort().join("\n"), b = [...globs].sort().join("\n");
  if (a !== b) err("R12", "the security-sensitive globs of labeler.yml differ from security-paths.yml");
  const owners = readFileSync(join(root, ".github", "CODEOWNERS"), "utf8").split("\n").map((l) => l.replace(/#.*/, "").trim()).filter(Boolean).map((l) => l.split(/\s+/));
  const patterns = new Set(owners.map((o) => o[0]));
  for (const o of owners) if (o.length < 2) err("R12", `CODEOWNERS line "${o[0]}" names no owner`);
  for (const p of sec) if (!patterns.has(`/${p}`)) err("R12", `CODEOWNERS has no line for the security path /${p}`);
  for (const d of topLevelFolders(root)) if (!patterns.has(`/${d}/`)) err("R12", `CODEOWNERS has no line for the top-level folder /${d}/`);
  return out;
}

export function checkAll(root) {
  const found = [];
  for (const w of loadWorkflows(root)) found.push(...checkWorkflow(w));
  found.push(...checkOwnership(root));
  return found;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const root = resolve(process.argv[2] ?? ".");
  if (!existsSync(join(root, ".github", "workflows"))) { console.error(`no .github/workflows in ${root}`); process.exit(64); }
  const found = checkAll(root);
  for (const f of found) console.log(`${f.rule} ${f.file}: ${f.msg}`);
  console.log(found.length ? `${found.length} break(s).` : "Every workflow rule holds.");
  process.exit(found.length ? 1 : 0);
}
