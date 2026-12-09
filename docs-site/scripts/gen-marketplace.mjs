#!/usr/bin/env node
// The outputs the Marketplace pages show (docs-site/marketplace/*.md), produced by running their commands with the
// real `alta`, in the order a person runs them, against the example charts repository (examples/charts-repo):
//   - run a repository: `alta repo index` builds its index and archives, `alta repo sign` signs it with the docs' example key
//     (written to a temporary folder and deleted with it);
//   - find and install: `alta repo add` (with the public half of that key), `alta repo update`, `alta search`, `alta pull`, then `alta install` (the plan
//     only, without --yes) against a sandboxed server in a temporary home with the fake programs;
//   - publish: a chart committed and pushed in a scratch git repository, then `alta publish`.
// The repository is served on 127.0.0.1 (a random port) and written as https://charts.example.org in the outputs, as a
// reader would see it with a real repository. Nothing leaves 127.0.0.1 and nothing on the machine is changed.
// Output: docs-site/.generated/marketplace/.
import { execFile, execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createHash, createPrivateKey, createPublicKey } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, writeOrCheck } from "./lib.mjs";
import { startServer } from "./gen-chart-quickstart.mjs";

const ALTA = join(ROOT, "tools/cli/bin/alta.mjs");
/** Runs `alta <args>` in `cwd`, without blocking this process (it serves the repository); stdout and stderr together. */
export function alta(args, cwd, env = {}) {
  return new Promise(resolve => execFile(process.execPath, [ALTA, ...args], { cwd, encoding: "utf8", env: { ...process.env, NO_COLOR: "1", ...env } },
    (e, stdout, stderr) => resolve({ out: `${stdout ?? ""}${stderr ?? ""}`, code: e ? (typeof e.code === "number" ? e.code : 1) : 0 })));
}

/** The address the pages show for the example repository. */
export const REPO_URL = "https://charts.example.org/index.json";
export const ARCHIVES = "https://charts.example.org/archives";
/** Where the pages keep the repository's private key: a file outside the repository, readable by its owner only. */
export const SIGNING_KEY = "~/keys/charts.key";
export const COMMIT = "3".repeat(40);
/** The commands of each page, as the page prints them (the replay swaps the address for the local one). */
export const COMMANDS = {
  "find-and-install": [
    `alta repo add community ${REPO_URL} --key community.pub`,
    "alta repo update community",
    "alta search notes",
    "alta search --locality local",
    "alta pull sky-notes",
    "alta install sky-notes",
  ],
  "add-a-repository": [
    `alta repo add community ${REPO_URL} --key community.pub`,
    "alta repo list",
    "alta repo update community",
    "alta repo list",
    "alta repo remove community",
  ],
  "run-a-repository": [
    `alta repo index . --checkouts checkouts --commit ${COMMIT} --archives ${ARCHIVES} --out public/index.json`,
    `alta repo sign public/index.json --key ${SIGNING_KEY}`,
  ],
  publish: [
    "git add morning-brief",
    'git commit -m "Morning brief"',
    "git push",
    "alta publish morning-brief",
    "alta lint morning-brief",
  ],
};
const SOURCE_DATE_EPOCH = "1796428800"; // 2026-12-05T00:00:00Z, for a stable index

/** A tiny static server for a folder, on 127.0.0.1 and a random port. */
function serve(dir) {
  const server = createServer((req, res) => {
    const p = join(dir, decodeURI(String(req.url).split("?")[0]));
    if (!p.startsWith(dir) || !existsSync(p) || !statSync(p).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": "application/octet-stream" });
    res.end(readFileSync(p));
  });
  return new Promise(r => server.listen(0, "127.0.0.1", () => r({ port: server.address().port, close: () => server.close() })));
}

/** An output as the page shows it: the temporary folders and the local address written as a reader sees them. */
function tidy(text, { home, local, work, name = "~/my-charts" }) {
  let s = text;
  for (const [from, to] of [[local, "https://charts.example.org"], [work, name], [home, "~"]]) s = s.split(from).join(to);
  return s
    .replace(/\d{4}-\d{2}-\d{2} \d{2}:\d{2}/g, "2026-12-05 09:00")
    .replace(/archive\/\d{4}-\d{2}-\d{2}\/repo-([\w-]+)\.[\w.-]+/g, "archive/2026-12-05/repo-$1.<time>")
    .replace(/\n+$/, "");
}

const run = (r, where) => { if (r.code !== 0) throw new Error(`gen-marketplace: ${where} exited ${r.code}:\n${r.out}`); return r; };

/** Runs a page's commands in `cwd` with the machine's environment; swaps the shown address for the local one. */
async function replay(list, cwd, env, ctx, local, key = "") {
  const done = [];
  for (const cmd of list) {
    const argv = cmd.replace(REPO_URL, `${local}/index.json`).replace(ARCHIVES, `${local}/archives`).replace(SIGNING_KEY, key).split(" ").slice(1);
    const r = await alta(argv, cwd, env);
    done.push({ cmd, code: r.code, out: tidy(r.out, ctx) });
  }
  return done;
}

export async function generate() {
  const temps = [];
  const tmp = prefix => { const d = realpathSync(mkdtempSync(join(tmpdir(), prefix))); temps.push(d); return d; };
  const home = tmp("alta-market-home-"), site = tmp("alta-market-site-"), work = tmp("alta-market-work-");
  const out = {};
  const servers = [];
  try {
    // 1. Run a repository: build the index of a copy of the example repository, as its maintainer does.
    const repo = join(work, "charts");
    cpSync(join(ROOT, "examples/charts-repo"), repo, { recursive: true });
    rmSync(join(repo, "index.json"));
    const web = await serve(site);
    servers.push(web);
    const local = `http://127.0.0.1:${web.port}`;
    const ctx = { home, local, work: repo };
    const env = { ALTA_HOME: home, ALTA_ROOT: home, ALTA_TEST_HTTP: "1", ALTA_USER_HOME: home, SOURCE_DATE_EPOCH, ALTA_CHARTS: "" };
    // The maintainer's key pair: the private half in a file only its owner reads, the public half for the readers.
    const keys = tmp("alta-market-keys-");
    // Made from a fixed seed so the pages are stable: it is the docs' example key, it signs nothing a machine trusts.
    const seed = createHash("sha256").update("alta docs: example charts repository").digest();
    const priv = createPrivateKey({ key: Buffer.concat([Buffer.from("302e020100300506032b657004220420", "hex"), seed]), format: "der", type: "pkcs8" });
    const key = join(keys, "charts.key");
    writeFileSync(key, priv.export({ format: "pem", type: "pkcs8" }), { mode: 0o600 });
    writeFileSync(join(work, "community.pub"), createPublicKey(priv).export({ format: "pem", type: "spki" }));
    const [index, signed] = await replay(COMMANDS["run-a-repository"], repo, env, { ...ctx, work: repo, name: "." }, local, key);
    run(index, "alta repo index");
    run(signed, "alta repo sign");
    out[".generated/marketplace/repo-index.txt"] = index.out;
    // The index holds the archives' address, so its sha256 is the one of the index at https://charts.example.org.
    const shown = createHash("sha256").update(readFileSync(join(repo, "public/index.json"), "utf8").split(local).join("https://charts.example.org")).digest("hex");
    out[".generated/marketplace/repo-sign.txt"] = signed.out.split(key).join(SIGNING_KEY).replace(/sha256 [0-9a-f]{64}/, `sha256 ${shown}`);
    out[".generated/marketplace/index-sky-notes.json"] = JSON.stringify(JSON.parse(readFileSync(join(repo, "public/index.json"), "utf8")).charts["sky-notes"], null, 2).split(local).join("https://charts.example.org") + "\n";
    // What the server serves: the index, its signature and its archives.
    cpSync(join(repo, "public"), site, { recursive: true });

    // 2. Add a repository: add, list, update, list, remove (in its own home).
    const home2 = tmp("alta-market-home-");
    const env2 = { ...env, ALTA_HOME: home2, ALTA_ROOT: home2, ALTA_USER_HOME: home2 };
    const added = await replay(COMMANDS["add-a-repository"], work, env2, { ...ctx, home: home2 }, local);
    added.forEach((r, i) => run(r, r.cmd));
    ["add", "list-before", "update", "list-after", "remove"].forEach((k, i) => { out[`.generated/marketplace/repo-${k}.txt`] = added[i].out; });

    // 3. Find and install: add, update, search, pull; then the install plan from a sandboxed server.
    const [add, update, search, local1, pull] = await replay(COMMANDS["find-and-install"].slice(0, 5), work, env, ctx, local);
    [add, update, search, local1, pull].forEach(r => run(r, r.cmd));
    out[".generated/marketplace/add.txt"] = add.out;
    out[".generated/marketplace/update.txt"] = update.out;
    out[".generated/marketplace/search.txt"] = search.out;
    out[".generated/marketplace/search-local.txt"] = local1.out;
    out[".generated/marketplace/pull.txt"] = pull.out;
    const pending = await alta(["pull", "tea-timer"], work, env);
    if (pending.code !== 1) throw new Error(`gen-marketplace: a pending chart was pulled:\n${pending.out}`);
    out[".generated/marketplace/pull-pending.txt"] = tidy(pending.out, ctx);
    // The machine: alta-os is installed (its chart comes with the engine); the server offers what was pulled.
    const os = join(home, ".local/state/alta/charts/alta-os");
    mkdirSync(os, { recursive: true });
    writeFileSync(join(os, "release.json"), JSON.stringify({ chart: "alta-os", version: "0.5.0", revision: 1, installedAt: "2026-01-01T00:00:00.000Z", conditions: {}, folder: join(ROOT, "engine") }));
    const empty = tmp("alta-market-charts-");
    const machine = await startServer(home, empty);
    try {
      const install = await alta(COMMANDS["find-and-install"][5].split(" ").slice(1), work, { ...env, ALTA_TOKEN: "docs-token", ALTA_PORT: String(machine.port) });
      run(install, "alta install sky-notes");
      out[".generated/marketplace/install.txt"] = tidy(install.out.split(String(machine.port)).join("8790"), ctx);
    } finally { machine.stop(); }

    // 4. Publish: a chart in a git repository whose commit is pushed (to a scratch remote, then given an https
    //    address as a real host would have), then `alta publish`, then the source in chart.json and `alta lint`.
    const mine = join(work, "my-charts"), remote = join(work, "remote.git");
    mkdirSync(mine);
    const gitEnv = { ...process.env, GIT_AUTHOR_NAME: "You", GIT_AUTHOR_EMAIL: "you@example.org", GIT_COMMITTER_NAME: "You", GIT_COMMITTER_EMAIL: "you@example.org",
      GIT_AUTHOR_DATE: "2026-12-05T09:00:00Z", GIT_COMMITTER_DATE: "2026-12-05T09:00:00Z", GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };
    const git = (args, cwd = mine) => execFileSync("git", args, { cwd, env: gitEnv, stdio: "pipe", encoding: "utf8" });
    git(["init", "-q", "--bare", "-b", "main", remote], work);
    git(["init", "-q", "-b", "main"]);
    run(await alta(["chart", "new", "morning-brief", "--kind", "agent"], mine), "alta chart new");
    git(["remote", "add", "origin", remote]);
    // The page's three git commands, as written.
    for (const cmd of COMMANDS.publish.slice(0, 3)) git(cmd === "git push" ? ["push", "-q", "-u", "origin", "main"] : cmd.match(/"[^"]*"|\S+/g).slice(1).map(a => a.replace(/^"|"$/g, "")));
    git(["remote", "set-url", "origin", "https://git.example.org/you/my-charts.git"]);
    const pctx = { ...ctx, work: mine };
    const published = await alta(["publish", "morning-brief"], mine);
    run(published, "alta publish");
    out[".generated/marketplace/publish.txt"] = tidy(published.out, pctx);
    const report = JSON.parse((await alta(["publish", "morning-brief", "--json"], mine)).out);
    out[".generated/marketplace/source.json"] = JSON.stringify(report.source, null, 2) + "\n";
    out[".generated/marketplace/pointer.json"] = JSON.stringify(report.pointer.content, null, 2) + "\n";
    const file = join(mine, "morning-brief/chart.json");
    const chart = JSON.parse(readFileSync(file, "utf8"));
    writeFileSync(file, JSON.stringify({ ...chart, source: report.source }, null, 2) + "\n");
    const linted = await alta(COMMANDS.publish[4].split(" ").slice(1), mine);
    run(linted, "alta lint");
    out[".generated/marketplace/lint-sourced.txt"] = tidy(linted.out, pctx);
    return out;
  } finally {
    for (const s of servers) s.close();
    for (const d of temps) rmSync(d, { recursive: true, force: true });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) writeOrCheck(await generate(), process.argv.includes("--check"), "marketplace");
