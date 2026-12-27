// The charts repository template (registry/): its layout, its example charts, its workflows under the repository's
// workflow rules, its pull request rules (tools/check-pr.mjs), pointer checkouts, and the index signature.
// Everything runs on temporary copies; git runs only on a temporary repository, through file:// addresses.
import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { generateKeyPairSync } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
// @ts-ignore: plain ESM script
import { parseYaml } from "../scripts/ci/yaml-lite.mjs";
// @ts-ignore: plain ESM script
import { checkWorkflow, loadWorkflows, triggers } from "../scripts/ci/check-workflows.mjs";
// @ts-ignore: plain ESM script
import { checkPr, publisherOf, changedFiles, compareVersions, readCodeowners, stage } from "../registry/tools/check-pr.mjs";
// @ts-ignore: plain ESM script
import { checkoutOne, pointerProblems } from "../registry/tools/checkout-sources.mjs";
// @ts-ignore: plain ESM script
import { pluginId } from "../registry/tools/read-chart.mjs";
// @ts-ignore: plain ESM script
import { completeModeration } from "../registry/tools/audit-text.mjs";
// @ts-ignore: plain ESM script
import { signIndex, verifyIndex, publicRaw, PAYLOAD_TYPE } from "../registry/tools/sign-index.mjs";
import { check } from "../tools/cli/src/check";
// alta lint as it ships: with World's scope (the charts carry an alta.world extension).
import "../tools/cli/src/world/index";
import { verifyIndex as machineVerifyIndex } from "../tools/cli/src/repos";
import { buildIndex } from "../tools/cli/src/index-build";
import { checkIndex } from "../core/charts/index-format";
import { pluginChartId } from "../core/plugins/chart";
import { treeDigest } from "../packages/sdk/src/index";
import { readTree } from "../packages/sdk/src/node";

const ROOT = process.cwd();
const REG = join(ROOT, "registry");
const read = (p: string) => readFileSync(join(REG, p), "utf8");
const json = (p: string) => JSON.parse(read(p));
const tmp = (name: string) => mkdtempSync(join(tmpdir(), `alta-registry-${name}-`));
const exampleCharts = readdirSync(join(REG, "charts")).sort();

/** A base and a head copy of the template, for a pull request. */
function pr() {
  const dir = tmp("pr");
  cpSync(REG, join(dir, "base"), { recursive: true });
  cpSync(REG, join(dir, "head"), { recursive: true });
  return { dir, base: join(dir, "base"), head: join(dir, "head") };
}
const edit = (file: string, f: (j: any) => void) => { const j = JSON.parse(readFileSync(file, "utf8")); f(j); writeFileSync(file, JSON.stringify(j, null, 2) + "\n"); };
const rules = (r: { problems: { rule: string }[] }) => r.problems.map((p) => p.rule);

describe("the template's layout", () => {
  it("has the files of a charts repository (alta.index/0.1 section 10) and its documents", () => {
    for (const f of ["README.md", "PUBLISHING.md", "REVIEWING.md", "MODERATION.md", "CODEOWNERS", "repo.json", "moderation.json", ".gitignore",
      "sources/README.md", "tools/check-pr.mjs", "tools/read-chart.mjs", "tools/audit-text.mjs", "tools/checkout-sources.mjs", "tools/sign-index.mjs", "tools/keep-archives.mjs", "tools/needs.mjs",
      ".github/workflows/pr.yml", ".github/workflows/index.yml", ".github/ISSUE_TEMPLATE/report-chart.yml",
      ".github/ISSUE_TEMPLATE/submit-chart.yml", ".github/ISSUE_TEMPLATE/config.yml", ".github/pull_request_template.md"]) {
      expect(existsSync(join(REG, f)), f).toBe(true);
    }
    expect(existsSync(join(REG, "index.json"))).toBe(false);
    for (const g of ["/index.json", "/index.json.sig", "/archives/", "/checkouts/"]) expect(read(".gitignore")).toContain(g);
  });

  it("repo.json is a community repository with https addresses, and every publisher file is named by its id", () => {
    const repo = json("repo.json");
    expect(repo.tier).toBe("community");
    for (const k of ["url", "report", "git"]) expect(repo[k]).toMatch(/^https:\/\//);
    for (const f of readdirSync(join(REG, "publishers"))) {
      const p = json(`publishers/${f}`);
      expect(p.id + ".json").toBe(f);
      expect(p.tier).toBe("community");
      expect(JSON.stringify(p)).not.toMatch(/@/);
    }
  });

  it("the example charts pass alta lint --strict", async () => {
    expect(exampleCharts.length).toBeGreaterThanOrEqual(2);
    const r = await check(exampleCharts.map((id) => join(REG, "charts", id)), { cwd: ROOT, strict: true });
    expect(r.files.map((f) => [f.path, f.problems.map((p) => p.rule), f.warnings.map((p) => p.rule)])).toEqual(
      exampleCharts.map((id) => [join("registry", "charts", id), [], []]));
    expect(r.ok).toBe(true);
  });

  it("alta repo index builds a valid index from it; nothing is installable before a review", async () => {
    const out = tmp("index");
    const r = await buildIndex(REG, { out: join(out, "index.json"), archives: "https://charts.example.org/archives", commit: "5".repeat(40), now: "2026-12-06T00:00:00Z" }, ROOT);
    expect(r.problems).toEqual([]);
    expect(checkIndex(r.index!)).toEqual([]);
    expect(Object.keys(r.index!.charts).sort()).toEqual(exampleCharts);
    for (const c of Object.values(r.index!.charts)) expect(c.versions[0].audit.status).toBe("pending");
    expect(r.archives.length).toBe(exampleCharts.length);
  });

  it("CODEOWNERS ties every chart of charts/ to its publisher's login, and lists the moderators", () => {
    const owners = readCodeowners(REG);
    for (const id of exampleCharts) {
      const chart = json(`charts/${id}/chart.json`);
      const login = json(`publishers/${publisherOf(chart)}.json`).github;
      expect(owners.find((o: any) => o.pattern === `/charts/${id}/`)?.owners, id).toContain(login);
    }
    for (const p of ["*", "/publishers/", "/moderation.json", "/.github/", "/tools/", "/CODEOWNERS"]) expect(owners.some((o: any) => o.pattern === p), p).toBe(true);
  });

  it("the documents name no internal work package and quote no e-mail address", () => {
    for (const f of ["README.md", "PUBLISHING.md", "REVIEWING.md", "MODERATION.md", ".github/pull_request_template.md"]) {
      const t = read(f);
      expect(t, f).not.toMatch(/\bWP-\d|\blot [A-Z0-9]|HANDOFF|oss\/integration/);
      expect(t, f).not.toMatch(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
    }
  });
});

describe("the template's workflows hold the repository's workflow rules (scripts/ci/check-workflows.mjs)", () => {
  const workflows = loadWorkflows(REG);
  const wf = (name: string) => workflows.find((w: any) => w.file === name)!;

  it("has pr.yml and index.yml, and every YAML file under .github reads", () => {
    expect(workflows.map((w: any) => w.file)).toEqual(["index.yml", "pr.yml"]);
    for (const f of readdirSync(join(REG, ".github", "ISSUE_TEMPLATE"))) expect(() => parseYaml(read(`.github/ISSUE_TEMPLATE/${f}`), f)).not.toThrow();
  });

  it("every rule holds; the only exception is the signing key of index.yml, which no pull request reaches", () => {
    expect(checkWorkflow(wf("pr.yml"))).toEqual([]);
    expect(checkWorkflow(wf("index.yml"))).toEqual([
      { file: "index.yml", rule: "R11", msg: expect.stringContaining("secrets.CHARTS_INDEX_SIGNING_KEY") },
    ]);
  });

  // The general rules (permissions, no secret from a pull request, pinned actions) are asserted for these workflows
  // in tests/ci-workflows.test.ts, with the repository's own. What is particular to the template stays here.
  it("only pr.yml runs for a pull request, and none of its jobs asks a write scope", () => {
    const fromPr = workflows.filter((w: any) => triggers(w.doc).some((t: string) => ["pull_request", "pull_request_review", "merge_group"].includes(t)));
    expect(fromPr.map((w: any) => w.file)).toEqual(["pr.yml"]);
    for (const w of fromPr) for (const [id, job] of Object.entries(w.doc.jobs) as [string, any][]) expect(Object.values(job.permissions ?? {}), id).not.toContain("write");
  });

  it("3. no workflow runs on pull_request_target or issue_comment; index.yml runs on main only", () => {
    for (const w of workflows) expect(triggers(w.doc).filter((t: string) => ["pull_request_target", "issue_comment"].includes(t)), w.file).toEqual([]);
    const index = wf("index.yml");
    expect(triggers(index.doc).sort()).toEqual(["push", "workflow_dispatch"]);
    expect(index.doc.on.push.branches).toEqual(["main"]);
    expect(index.doc.jobs.build.if).toMatch(/vars\.CHARTS_INDEX_ENABLED == 'true'/);
    expect(index.doc.jobs.build.if).toMatch(/github\.ref == 'refs\/heads\/main'/);
    expect(index.doc.jobs.build.environment).toBe("index-signing");
    expect(index.text.match(/secrets\.\w+/g)).toEqual(["secrets.CHARTS_INDEX_SIGNING_KEY", "secrets.CLOUDFLARE_API_TOKEN", "secrets.CLOUDFLARE_ACCOUNT_ID"]);
    expect(index.text).toContain("--project-name alta-charts");
  });

  it("pr.yml runs the tools of the base branch only, and the locality test stays off until its image exists", () => {
    const w = wf("pr.yml");
    const runs = Object.values(w.doc.jobs).flatMap((j: any) => j.steps).map((s: any) => String(s.run ?? "")).join("\n");
    const tools = [...runs.matchAll(/node\s+(\S+)/g)].map((m) => m[1]);
    expect(tools.length).toBeGreaterThan(3);
    for (const t of tools) expect(t).toMatch(/^base\/tools\//);
    expect(runs).toMatch(/alta"? lint --strict/);
    expect(runs).toMatch(/alta"? repo index/);
    expect(w.doc.jobs.checks.steps[0].with.ref).toBe("${{ github.event.pull_request.base.sha }}");
    expect(w.doc.jobs.locality.if).toBe("${{ vars.LOCALITY_TEST_ENABLED == 'true' }}");
    expect(w.doc.jobs.locality.needs).toBe("checks");
    expect(runs).toMatch(/--network none/);
  });
});

describe("check-pr: what a pull request may change, and by whom", () => {
  it("compares versions in semver order", () => {
    expect(compareVersions("1.0.1", "1.0.0")).toBeGreaterThan(0);
    expect(compareVersions("1.0.0", "1.0.0-rc.1")).toBeGreaterThan(0);
    expect(compareVersions("1.0.0-rc.2", "1.0.0-rc.10")).toBeLessThan(0);
    expect(compareVersions("0.9.0", "0.10.0")).toBeLessThan(0);
  });

  it("allows a publisher to update their own chart with a new version", () => {
    const { base, head } = pr();
    edit(join(head, "charts/evening-walk/chart.json"), (c) => { c.version = "1.1.0"; c.extensions["ai.altasystem.store"].changes = { en: "A longer walk.", fr: "Une marche plus longue." }; });
    expect(changedFiles(base, head)).toEqual([{ path: "charts/evening-walk/chart.json", status: "modified" }]);
    const r = checkPr({ base, head, author: "example-publisher" });
    expect(r.problems).toEqual([]);
    expect(r.charts.map((c: any) => `${c.id}@${c.version}`)).toEqual(["evening-walk@1.1.0"]);
  });

  it("refuses a pull request that edits another publisher's chart (acceptance)", () => {
    const { base, head } = pr();
    edit(join(head, "charts/note-keeper/chart.json"), (c) => { c.version = "1.0.1"; });
    const r = checkPr({ base, head, author: "someone-else" });
    expect(r.ok).toBe(false);
    expect(rules(r)).toEqual(expect.arrayContaining(["pr.owner", "pr.publisher-login"]));
    // Re-pointing the chart at a publisher file of their own does not help either.
    writeFileSync(join(head, "publishers/someone-else.json"), JSON.stringify({ id: "someone-else", name: "Someone else", tier: "community", github: "someone-else" }));
    edit(join(head, "charts/note-keeper/chart.json"), (c) => { c.author = { name: "Someone else" }; });
    const r2 = checkPr({ base, head, author: "someone-else" });
    expect(rules(r2)).toEqual(expect.arrayContaining(["pr.owner", "pr.publisher-change"]));
  });

  it("refuses any change to what CI generates, even by a moderator", () => {
    const { base, head } = pr();
    writeFileSync(join(head, "index.json"), "{}");
    mkdirSync(join(head, "archives"));
    writeFileSync(join(head, "archives/x.alta.tar"), "x");
    const r = checkPr({ base, head, author: "a-moderator", moderators: ["a-moderator"] });
    expect(r.problems.map((p: any) => [p.path, p.rule])).toEqual([["archives/x.alta.tar", "pr.generated"], ["index.json", "pr.generated"]]);
  });

  it("keeps the repository's own files and the moderation for moderators", () => {
    const { base, head } = pr();
    writeFileSync(join(head, "moderation.json"), JSON.stringify({ "evening-walk@1.0.0": { audit: { status: "pass", at: "2026-12-06T00:00:00Z", by: "me" } } }));
    writeFileSync(join(head, "tools/check-pr.mjs"), "// emptied\n");
    const r = checkPr({ base, head, author: "example-publisher" });
    expect(rules(r)).toEqual(["pr.moderators-only", "pr.moderators-only"]);
    expect(checkPr({ base, head, author: "a-moderator", moderators: ["a-moderator"] }).ok).toBe(true);
    // A moderator named on the /publishers/ line of the base CODEOWNERS counts too; the pull request's own CODEOWNERS does not.
    writeFileSync(join(base, "CODEOWNERS"), read("CODEOWNERS").replace(/^\/publishers\/.*$/m, "/publishers/ @altasystem-ai/charts-moderators @mod-one"));
    cpSync(join(base, "CODEOWNERS"), join(head, "CODEOWNERS"));
    expect(checkPr({ base, head, author: "mod-one" }).ok).toBe(true);
    writeFileSync(join(head, "CODEOWNERS"), read("CODEOWNERS").replace(/^\/publishers\/.*$/m, "/publishers/ @intruder"));
    expect(rules(checkPr({ base, head, author: "intruder" }))).toContain("pr.moderators-only");
  });

  it("never lets a published version change, nor a chart be deleted", () => {
    const { base, head } = pr();
    writeFileSync(join(head, "charts/note-keeper/agents/keeper/AGENTS.md"), "# Changed\n");
    expect(rules(checkPr({ base, head, author: "example-publisher" }))).toEqual(["pr.version"]);
    rmSync(join(head, "charts/evening-walk"), { recursive: true });
    expect(rules(checkPr({ base, head, author: "example-publisher" }))).toContain("pr.delete");
  });

  it("checks a new chart: reserved and taken ids, its publisher file, privacy and origin", () => {
    const { base, head } = pr();
    const add = (id: string, f: (c: any) => void = () => {}) => {
      cpSync(join(head, "charts/note-keeper"), join(head, "charts", id), { recursive: true });
      edit(join(head, "charts", id, "chart.json"), (c) => { c.name = id; f(c); });
    };
    writeFileSync(join(head, "publishers/new-one.json"), JSON.stringify({ id: "new-one", name: "New one", tier: "community", github: "new-one" }));
    add("pocket-notes", (c) => { c.author = { name: "New one" }; });
    expect(checkPr({ base, head, author: "new-one" }).problems).toEqual([]);

    add("alta-notes", (c) => { c.author = { name: "New one" }; });
    add("other-notes", (c) => { c.author = { name: "New one" }; c.extensions["ai.altasystem.store"].privacy = "personal"; c.extensions["ai.altasystem.engine"] = { origin: "alta" }; });
    add("wrong-id", (c) => { c.author = { name: "New one" }; c.name = "right-id"; });
    writeFileSync(join(base, "moderation.json"), JSON.stringify({ "old-notes@1.0.0": { withdrawn: { at: "2026-01-01T00:00:00Z", reason: { en: "x", fr: "x" } } } }));
    add("old-notes", (c) => { c.author = { name: "New one" }; });
    cpSync(join(base, "moderation.json"), join(head, "moderation.json"));
    const r = checkPr({ base, head, author: "new-one" });
    expect(r.problems.map((p: any) => `${p.path} ${p.rule}`).sort()).toEqual([
      "charts/alta-notes/ pr.reserved-id",
      "charts/old-notes/ pr.taken",
      "charts/old-notes/ pr.version",
      "charts/other-notes/ pr.origin",
      "charts/other-notes/ pr.shareable",
      "charts/wrong-id/ pr.id",
    ]);
  });

  it("lets a publisher add only their own publisher file, as community, and keeps tier and login for moderators", () => {
    const { base, head } = pr();
    writeFileSync(join(head, "publishers/someone.json"), JSON.stringify({ id: "someone", name: "Someone", tier: "verified", github: "someone-else" }));
    expect(rules(checkPr({ base, head, author: "someone" }))).toEqual(["pr.publisher-file", "pr.publisher-file"]);
    rmSync(join(head, "publishers/someone.json"));
    edit(join(head, "publishers/example-publisher.json"), (p) => { p.tier = "verified"; });
    expect(rules(checkPr({ base, head, author: "example-publisher" }))).toEqual(["pr.publisher-file"]);
    edit(join(head, "publishers/example-publisher.json"), (p) => { p.tier = "community"; p.url = "https://example-publisher.example.org"; });
    expect(checkPr({ base, head, author: "example-publisher" }).ok).toBe(true);
    expect(rules(checkPr({ base, head, author: "someone" }))).toEqual(["pr.publisher-file"]);
  });
});

describe("a pointer, end to end: checkout at its commit, check-pr, then alta repo index on the staged change", () => {
  it("fetches with constant git arguments, checks the owner and the digest", async () => {
    const { dir, base, head } = pr();
    // The publisher's own repository, a temporary git repository with the chart in chart/.
    const src = join(dir, "publisher-repo");
    cpSync(join(REG, "charts/note-keeper"), join(src, "chart"), { recursive: true });
    edit(join(src, "chart/chart.json"), (c) => { c.name = "pocket-notes"; });
    const git = (...a: string[]) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...a], { cwd: src, encoding: "utf8" }).trim();
    git("init", "-q");
    git("add", ".");
    git("commit", "-q", "-m", "chart");
    const commit = git("rev-parse", "HEAD");
    const sha256 = treeDigest(readTree(join(src, "chart")));
    const ptr = { git: `file://${src}`, commit, path: "chart", sha256 };
    writeFileSync(join(head, "sources/pocket-notes.json"), JSON.stringify(ptr, null, 2));

    expect(pointerProblems(ptr, {})).toEqual(["git: https only"]);
    expect(pointerProblems({ ...ptr, commit: "main" }, { ALTA_TEST_GIT: "1" })).toEqual(["commit: a full commit (40 hex characters)"]);
    expect(pointerProblems({ ...ptr, path: "../x" }, { ALTA_TEST_GIT: "1" })).toEqual(["path: a folder inside the repository"]);
    const checkouts = join(dir, "checkouts");
    const before = process.env.ALTA_TEST_GIT;
    process.env.ALTA_TEST_GIT = "1";
    try { expect(checkoutOne("pocket-notes", ptr, checkouts)).toEqual([]); } finally { if (before === undefined) delete process.env.ALTA_TEST_GIT; else process.env.ALTA_TEST_GIT = before; }
    expect(existsSync(join(checkouts, "pocket-notes/.git"))).toBe(false);
    expect(treeDigest(readTree(join(checkouts, "pocket-notes")))).toBe(sha256);

    // The chart says example-publisher: only that login may list it.
    expect(rules(checkPr({ base, head, author: "someone-else", checkouts }))).toEqual(["pr.publisher-login"]);
    const r = checkPr({ base, head, author: "example-publisher", checkouts });
    expect(r.problems).toEqual([]);
    const staged = join(dir, "stage");
    stage(r, { base, head }, staged);
    expect(readdirSync(join(staged, "sources"))).toEqual(["pocket-notes.json"]);
    expect(readdirSync(join(staged, "charts"))).toEqual([]);
    // The index takes https sources only: the staged pointer names the publisher's public address (the checkout is local).
    edit(join(staged, "sources/pocket-notes.json"), (p) => { p.git = "https://git.example.org/example-publisher/pocket-notes"; });
    const built = await buildIndex(staged, { checkouts, commit: "6".repeat(40), now: "2026-12-06T00:00:00Z" }, ROOT);
    expect(built.problems).toEqual([]);
    expect(built.index!.charts["pocket-notes"].versions[0].digest).toBe(sha256);

    // A pointer whose digest does not match what is at the commit is refused by the index build.
    edit(join(staged, "sources/pocket-notes.json"), (p) => { p.sha256 = "a".repeat(64); });
    const bad = await buildIndex(staged, { checkouts, commit: "6".repeat(40) }, ROOT);
    expect(bad.problems.join("\n")).toMatch(/tree digest/);
  });

  it("lists an Agent Plugin alone: fetched, checked, audited and indexed from its plugin.json", async () => {
    const { dir, base, head } = pr();
    const src = join(dir, "publisher-repo");
    mkdirSync(join(src, "tides/skills/tide-table"), { recursive: true });
    writeFileSync(join(src, "tides/plugin.json"), JSON.stringify({ $schema: "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json", name: "tides", version: "1.0.0", description: "Reads a tide table.", author: { name: "Example publisher" }, license: "MIT" }));
    writeFileSync(join(src, "tides/skills/tide-table/SKILL.md"), "---\nname: tide-table\ndescription: Reads a tide table.\n---\n\n# The tide table\n\nSay the next high tide.\n");
    const git = (...a: string[]) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...a], { cwd: src, encoding: "utf8" }).trim();
    git("init", "-q"); git("add", "."); git("commit", "-q", "-m", "plugin");
    const sha256 = treeDigest(readTree(join(src, "tides")));
    const ptr = { git: `file://${src}`, commit: git("rev-parse", "HEAD"), path: "tides", sha256 };
    const checkouts = join(dir, "checkouts");
    const before = process.env.ALTA_TEST_GIT;
    process.env.ALTA_TEST_GIT = "1";
    try {
      expect(checkoutOne("tides", ptr, checkouts)).toEqual([]);
      expect(checkoutOne("nothing", { ...ptr, path: "tides/skills" }, checkouts).join()).toMatch(/no chart\.json, and no plugin\.json/);
    } finally { if (before === undefined) delete process.env.ALTA_TEST_GIT; else process.env.ALTA_TEST_GIT = before; }

    writeFileSync(join(head, "sources/tides.json"), JSON.stringify(ptr));
    expect(rules(checkPr({ base, head, author: "someone-else", checkouts }))).toEqual(["pr.publisher-login"]);
    const r = checkPr({ base, head, author: "example-publisher", checkouts });
    expect(r.problems).toEqual([]);
    expect(r.charts).toMatchObject([{ id: "tides", version: "1.0.0", publisher: "example-publisher" }]);
    expect(completeModeration(head, { checkouts }).moderation["tides@1.0.0"].audit.status).toBe("pass");

    // A file named otherwise, and the same version with other files, are refused as they are for a chart.
    cpSync(join(head, "sources/tides.json"), join(head, "sources/waves.json"));
    cpSync(join(checkouts, "tides"), join(checkouts, "waves"), { recursive: true });
    expect(rules(checkPr({ base, head, author: "example-publisher", checkouts }))).toEqual(["pr.id"]);
    rmSync(join(head, "sources/waves.json"));
    writeFileSync(join(base, "sources/tides.json"), JSON.stringify({ ...ptr, commit: "1".repeat(40) }));
    expect(rules(checkPr({ base, head, author: "example-publisher", checkouts, baseCheckouts: checkouts }))).toContain("pr.version");
    rmSync(join(base, "sources/tides.json"));

    const staged = join(dir, "stage");
    stage(r, { base, head }, staged);
    edit(join(staged, "sources/tides.json"), (p) => { p.git = "https://git.example.org/example-publisher/tides"; });
    const built = await buildIndex(staged, { checkouts, commit: "6".repeat(40), now: "2026-12-06T00:00:00Z" }, ROOT);
    expect(built.problems).toEqual([]);
    expect(built.index!.charts.tides).toMatchObject({ versions: [{ version: "1.0.0" }] });
  });

  it("gives a plugin the id the index build gives its chart", () => {
    for (const n of ["tides", "Tide Tables", "claude-notes", "9lives", "a", "x".repeat(60)]) expect(pluginId(n)).toBe(pluginChartId(n));
  });
});

describe("the index signature", () => {
  it("signs index.json as a DSSE envelope with Ed25519 and verifies it; a changed index or another key does not verify", () => {
    const { privateKey } = generateKeyPairSync("ed25519");
    const pem = privateKey.export({ format: "pem", type: "pkcs8" });
    const pub = publicRaw(privateKey).toString("base64");
    const index = Buffer.from(JSON.stringify({ schema: "alta.index/0.1" }));
    const env = signIndex(index, pem, "community-2027");
    expect(env.payloadType).toBe(PAYLOAD_TYPE);
    expect(env.signatures[0].keyid).toBe("community-2027");
    expect(verifyIndex(index, env, pub)).toBe(true);
    expect(verifyIndex(Buffer.from("{}"), env, pub)).toBe(false);
    const other = publicRaw(generateKeyPairSync("ed25519").privateKey).toString("base64");
    expect(verifyIndex(index, env, other)).toBe(false);
    expect(() => signIndex(index, generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ format: "pem", type: "pkcs8" }), "x")).toThrow(/Ed25519/);
  });

  it("the index the workflow signs is the one `alta repo update` accepts, whatever its size", () => {
    const { privateKey } = generateKeyPairSync("ed25519");
    const pem = privateKey.export({ format: "pem", type: "pkcs8" });
    const entry = { name: "x", url: "https://example.org/index.json", added: "2026-12-06T00:00:00Z", key: { alg: "ed25519" as const, public: publicRaw(privateKey).toString("base64") } };
    const index = Buffer.from(JSON.stringify({ schema: "alta.index/0.1", generatedAt: "2026-12-06T00:00:00Z", repo: { id: "community" }, pad: "x".repeat(200_000) }));
    const sig = Buffer.from(JSON.stringify(signIndex(index, pem, "community-2027"), null, 2));
    expect(sig.length).toBeLessThan(64 * 1024);   // what the client reads of a signature
    expect(machineVerifyIndex(index, sig, entry)).toMatchObject({ ok: true, state: "verified" });
    expect(machineVerifyIndex(Buffer.from("{}"), sig, entry).ok).toBe(false);
  });

  it("reads the key from a file, never from an argument value", () => {
    const dir = tmp("sign");
    const { privateKey } = generateKeyPairSync("ed25519");
    writeFileSync(join(dir, "key.pem"), privateKey.export({ format: "pem", type: "pkcs8" }), { mode: 0o600 });
    writeFileSync(join(dir, "index.json"), "{}\n");
    const tool = join(REG, "tools/sign-index.mjs");
    execFileSync(process.execPath, [tool, join(dir, "index.json"), "--key-file", join(dir, "key.pem"), "--keyid", "k1"]);
    const pub = execFileSync(process.execPath, [tool, "--print-public", "--key-file", join(dir, "key.pem")], { encoding: "utf8" }).trim();
    expect(Buffer.from(pub, "base64").length).toBe(32);
    expect(execFileSync(process.execPath, [tool, join(dir, "index.json"), "--verify", join(dir, "index.json.sig"), "--public", pub], { encoding: "utf8" })).toMatch(/^verified/);
    expect(read("tools/sign-index.mjs")).not.toMatch(/--key\s+<value>|--private-key/);
  });
});
