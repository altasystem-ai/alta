// The contribution flow's files (.github/**, scripts/ci/**, docs/oss proposals) hold the rules they promise: fork-safe
// workflows, pinned actions, an unreachable publish job, a guarded AI review, and ownership lists that agree.
// Nothing here talks to GitHub: the files are read and parsed locally.
import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
// @ts-ignore: plain ESM script
import { parseYaml } from "../scripts/ci/yaml-lite.mjs";
// @ts-ignore: plain ESM script
import { checkAll, checkWorkflow, loadWorkflows, triggers } from "../scripts/ci/check-workflows.mjs";
// @ts-ignore: plain ESM script
import { lanesFor } from "../scripts/ci/changed-lanes.mjs";
// @ts-ignore: plain ESM script
import { dcoFailures, readCommits } from "../scripts/ci/check-dco.mjs";
import { claFailures, emailHash, signatureProblems } from "../scripts/ci/check-cla.mjs";

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const yaml = (p: string) => parseYaml(read(p), p);
type Workflow = { file: string; text: string; doc: any };
const workflows: Workflow[] = loadWorkflows(ROOT);
// The charts repository template's workflows (registry/.github/workflows) hold the same general rules (1, 2, 4).
const registryWorkflows: Workflow[] = loadWorkflows(join(ROOT, "registry")).map((w: Workflow) => ({ ...w, file: `registry/${w.file}` }));
const everyWorkflow: Workflow[] = [...workflows, ...registryWorkflows];
const wf = (name: string) => workflows.find((w) => w.file === name)!;
const rulesOf = (w: Workflow) => checkWorkflow(w).map((f: { rule: string }) => f.rule);
const mutate = (name: string, from: string | RegExp, to: string): Workflow => {
  const text = wf(name).text.replace(from, to);
  expect(text).not.toBe(wf(name).text);
  return { file: name, text, doc: parseYaml(text, name) };
};

describe("yaml-lite, the reader the checks use", () => {
  it("reads the subset the CI files are written in", () => {
    const doc = parseYaml([
      "# comment",
      "on:",
      "  push:",
      "    branches: [main, 'rel/*']",
      "a: \"x # not a comment\"  # a comment",
      "b: it's plain",
      "c: {}",
      "d: { k: v, n: 2 }",
      "e: |",
      "  line one",
      "    indented",
      "",
      "  line three",
      "f: >-",
      "  folded",
      "  text",
      "g:",
      "- one",
      "- k: v",
      "  m: true",
      "h: null",
      "i: 'it''s'",
    ].join("\n"));
    expect(doc).toEqual({
      on: { push: { branches: ["main", "rel/*"] } },
      a: "x # not a comment",
      b: "it's plain",
      c: {},
      d: { k: "v", n: 2 },
      e: "line one\n  indented\n\nline three\n",
      f: "folded text",
      g: ["one", { k: "v", m: true }],
      h: null,
      i: "it's",
    });
  });

  it("refuses what it does not read, with the line", () => {
    expect(() => parseYaml("a: &x 1\nb: *x\n", "f.yml")).toThrow(/f\.yml:1: anchors/);
    expect(() => parseYaml("a: one\n  two\n", "f.yml")).toThrow(/f\.yml:2:.*multi-line plain/);
    expect(() => parseYaml("a: 1\na: 2\n", "f.yml")).toThrow(/duplicate key/);
    expect(() => parseYaml("a: [1,\n  2]\n", "f.yml")).toThrow(/f\.yml:2:/);
  });

  it("reads every YAML file under .github", () => {
    const files: string[] = [];
    const walk = (d: string) => {
      for (const e of readdirSync(join(ROOT, d), { withFileTypes: true })) {
        if (e.isDirectory()) walk(join(d, e.name));
        else if (/\.ya?ml$/.test(e.name)) files.push(join(d, e.name));
      }
    };
    walk(".github");
    expect(files.length).toBeGreaterThanOrEqual(17);
    for (const f of files) expect(() => yaml(f), f).not.toThrow();
  });
});

describe("the workflows hold the repository's rules", () => {
  it("has the expected workflows", () => {
    expect(workflows.map((w) => w.file)).toEqual(
      ["ai-review.yml", "ci.yml", "cla.yml", "docs-deploy.yml", "docs-preview.yml", "labeler.yml", "release.yml", "review-gate.yml"]);
  });

  it("every rule holds today (scripts/ci/check-workflows.mjs)", () => {
    expect(checkAll(ROOT)).toEqual([]);
  });

  it("1. top-level permissions are contents: read or empty", () => {
    expect(registryWorkflows.length).toBeGreaterThan(0);
    for (const w of everyWorkflow) expect([{}, { contents: "read" }], w.file).toContainEqual(w.doc.permissions);
    expect(rulesOf(mutate("cla.yml", "permissions:\n  contents: read", "permissions:\n  contents: write"))).toContain("R1");
  });

  it("2. a workflow a pull request starts uses no secret and asks no write scope", () => {
    expect(everyWorkflow.filter((w) => triggers(w.doc).includes("pull_request")).map((w) => w.file)).toContain("registry/pr.yml");
    for (const w of everyWorkflow.filter((w) => triggers(w.doc).includes("pull_request"))) {
      expect([...w.text.matchAll(/secrets\.(\w+)/g)].map((m) => m[1]).filter((s) => s !== "GITHUB_TOKEN"), w.file).toEqual([]);
    }
    expect(rulesOf(mutate("ci.yml", "GITLEAKS_VERSION: \"8.30.1\"", "GITLEAKS_VERSION: ${{ secrets.LEAK }}"))).toContain("R2");
    expect(rulesOf(mutate("review-gate.yml", "pull-requests: read", "pull-requests: write"))).toContain("R2");
  });

  it("3. pull_request_target and issue_comment never check out or run the pull request's code", () => {
    for (const name of ["labeler.yml", "ai-review.yml"]) {
      const w = wf(name);
      expect(triggers(w.doc).some((t: string) => ["pull_request_target", "issue_comment"].includes(t))).toBe(true);
      const checkouts = Object.values(w.doc.jobs).flatMap((j: any) => j.steps).filter((s: any) => String(s.uses ?? "").startsWith("actions/checkout@"));
      for (const c of checkouts as any[]) {
        expect(String(c.with?.ref ?? "")).not.toMatch(/head/);
        expect(c.with?.["sparse-checkout"]).toBeTruthy();
      }
    }
    expect(rulesOf(mutate("labeler.yml", "ref: ${{ github.event.pull_request.base.sha }}", "ref: ${{ github.event.pull_request.head.sha }}"))).toContain("R3");
    expect(rulesOf(mutate("labeler.yml", "set -euo pipefail", "npm ci && set -euo pipefail"))).toContain("R3");
  });

  it("4. every action is pinned to a 40-hex commit with its tag in a comment", () => {
    const uses = everyWorkflow.flatMap((w) => [...w.text.matchAll(/uses:\s*(\S+)(.*)/g)].map((m) => ({ ref: m[1], rest: m[2], file: w.file })));
    expect(uses.length).toBeGreaterThan(10);
    for (const u of uses) {
      expect(u.ref, u.file).toMatch(/^[\w.-]+\/[\w.-]+@[0-9a-f]{40}$/);
      expect(u.rest, u.file).toMatch(/#\s*v\d+\.\d+\.\d+/);
    }
    expect(rulesOf(mutate("cla.yml", /actions\/checkout@[0-9a-f]{40}/, "actions/checkout@v7"))).toContain("R4");
  });

  it("5. ci.yml runs in the merge queue and cancels superseded runs of a pull request and of main", () => {
    const ci = wf("ci.yml").doc;
    expect(triggers(ci)).toEqual(expect.arrayContaining(["pull_request", "push", "merge_group"]));
    expect(triggers(ci)).not.toContain("pull_request_target");
    expect(ci.concurrency.group).toMatch(/pull_request\.number/);
    expect(ci.concurrency["cancel-in-progress"]).toMatch(/pull_request/);
    // A push to main: the branch's group, so a newer commit cancels the older run (the same tests, never twice).
    expect(ci.concurrency.group).toMatch(/'push' && github\.ref/);
    expect(ci.concurrency["cancel-in-progress"]).toMatch(/'push'/);
    // The nightly run and the merge queue: each run its own group, never replaced by the next.
    expect(ci.concurrency.group).toMatch(/github\.run_id/);
    expect(rulesOf(mutate("ci.yml", "|| github.run_id }}", "|| github.sha }}"))).toContain("R5");
    expect(rulesOf(mutate("ci.yml", "github.event_name == 'push' && github.ref || ", ""))).toContain("R5");
    expect(rulesOf(mutate("ci.yml", "  merge_group:\n    types: [checks_requested]\n", ""))).toContain("R5");
  });

  it("6. release.yml publishes on a push to main, tokenless with provenance; the AI review is off until the owner turns it on", () => {
    const rel = wf("release.yml").doc.jobs.release;
    expect(Object.keys(wf("release.yml").doc.jobs)).toEqual(["release"]);
    expect(rel.permissions).toEqual({ contents: "write", "pull-requests": "write", "id-token": "write" });
    expect(rel.environment).toBeUndefined();
    expect(wf("release.yml").text).not.toMatch(/NPM_TOKEN|NODE_AUTH_TOKEN/);
    expect(JSON.stringify(rel.steps)).toMatch(/npx changeset publish/);
    // changesets/action v2's inputs and outputs (v1's version/title/commit and hasChangesets are gone).
    const cs = rel.steps.find((s: any) => String(s.uses).startsWith("changesets/action@"));
    expect(Object.keys(cs.with).sort()).toEqual(["commit-message", "pr-title", "publish-script", "version-script"]);
    expect(cs.with["publish-script"]).toBe("npx changeset publish");
    expect(cs.env).toEqual({ NPM_CONFIG_PROVENANCE: "true" });
    expect(rulesOf(mutate("release.yml", "      id-token: write # npm trusted publishing\n", ""))).toContain("R6");
    expect(rulesOf(mutate("release.yml", "  push:\n    branches: [main]\n", "  push:\n    branches: [main]\n  workflow_dispatch:\n"))).toContain("R6");
    const ai = wf("ai-review.yml").doc;
    expect(Object.keys(ai.jobs)).toEqual(["review"]);
    expect(ai.jobs.review.if).toMatch(/vars\.AI_REVIEW_ENABLED == 'true'/);
    expect(ai.jobs.review.if).toMatch(/OWNER.*MEMBER.*COLLABORATOR/);
    const step = ai.jobs.review.steps.find((s: any) => String(s.uses).startsWith("anthropics/claude-code-action@"));
    expect(step.with.claude_args).toMatch(/--disallowedTools "[^"]*Edit[^"]*Write/);
    expect(step.with.claude_args).not.toMatch(/Bash\((?!gh pr (view|diff))/);
    expect(rulesOf(mutate("ai-review.yml", "vars.AI_REVIEW_ENABLED == 'true' && ", ""))).toContain("R6");
  });

  it("the self-hosted Mac takes no fork code and blocks no merge", () => {
    const ci = wf("ci.yml").doc;
    expect(String(ci.jobs["engine-macos"]["runs-on"])).toMatch(/head\.repo\.full_name == github\.repository.*alta-mini.*'macos-latest'/);
    expect(ci.jobs["ci-ok"].needs).not.toContain("engine-macos");
    expect(ci.jobs["ci-ok"].needs).toContain("engine");
    // On a push to main, a newer commit replaces the Mac's waiting run of the same suite; other events keep their own.
    expect(ci.jobs["engine-macos"].concurrency.group).toBe("engine-macos-${{ matrix.suite }}-${{ github.event_name == 'push' && github.ref || github.run_id }}");
    expect(rulesOf(mutate("ci.yml", "github.event_name != 'pull_request' || github.event.pull_request.head.repo.full_name == github.repository", "true"))).toContain("R13");
    expect(rulesOf(mutate("ci.yml", "engine, e2e, secrets", "engine, engine-macos, e2e, secrets"))).toContain("R13");
    expect(rulesOf(mutate("cla.yml", "runs-on: ubuntu-latest", "runs-on: [self-hosted, alta-mini]"))).toContain("R13");
  });

  it("the live run on a real OpenClaw is nightly or manual, on the self-hosted Mac, and blocks no merge", () => {
    const ci = wf("ci.yml").doc;
    const live = ci.jobs.live;
    expect(live.if).toBe("${{ github.event_name == 'schedule' || github.event_name == 'workflow_dispatch' }}");
    expect(String(live["runs-on"])).toMatch(/alta-mini/);
    expect(JSON.stringify(live.steps)).toMatch(/scripts\/ci\/live-openclaw\.sh/);
    expect(ci.jobs["ci-ok"].needs).not.toContain("live");
    expect(rulesOf(mutate("ci.yml", "github.event_name == 'schedule' || github.event_name == 'workflow_dispatch'", "github.event_name != 'pull_request'"))).toContain("R14");
    expect(rulesOf(mutate("ci.yml", "engine, e2e, secrets", "engine, live, e2e, secrets"))).toContain("R13");
  });

  it("event text never reaches a shell, checkouts drop their token, jobs time out and stay off on a private repo", () => {
    expect(rulesOf(mutate("cla.yml", 'run: node scripts/ci/check-cla.mjs "$BASE_SHA" "$HEAD_SHA"', "run: echo ${{ github.event.pull_request.title }}"))).toContain("R7");
    expect(rulesOf(mutate("cla.yml", "persist-credentials: false", "persist-credentials: true"))).toContain("R8");
    expect(rulesOf(mutate("cla.yml", "    timeout-minutes: 5\n", ""))).toContain("R9");
    expect(rulesOf(mutate("cla.yml", "    if: ${{ vars.CLA_CHECK_ENABLED == 'true' && (!github.event.repository.private || vars.CI_ON_PRIVATE == 'true') }}\n", ""))).toContain("R10");
  });

  it("the variables the workflows read are declared for actionlint", () => {
    const used = new Set(workflows.flatMap((w) => [...w.text.matchAll(/vars\.([A-Z_]+)/g)].map((m) => m[1])));
    expect([...used].sort()).toEqual([...yaml(".github/actionlint.yaml")["config-variables"]].sort());
  });
});

describe("ownership, labels and templates", () => {
  const security: string[] = yaml(".github/security-paths.yml").paths;

  it("security paths exist in the repository", () => {
    const files = execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" }).split("\n");
    for (const p of security) {
      if (p.startsWith(".github/") || p === ".gitleaks.toml" || p.startsWith("scripts/ci/")) continue;
      const re = new RegExp("^" + p.replace(/[.+^$()|[\]\\]/g, "\\$&").replace(/\*\*/g, "\u0000").replace(/\*/g, "[^/]*").replace(/\u0000/g, ".*") + "$");
      expect(files.some((f) => re.test(f)), p).toBe(true);
    }
  });

  it("CODEOWNERS, labeler.yml and security-paths.yml agree (rule R12)", () => {
    const owners = read(".github/CODEOWNERS");
    for (const p of security) expect(owners).toMatch(new RegExp(`^/${p.replace(/[.*+?^$()|[\]\\]/g, "\\$&")}\\s+@`, "m"));
    expect(owners).toMatch(/^\*\s+@altasystem-ai\/maintainers$/m);
  });

  it("issue forms are complete and blank issues are off", () => {
    expect(yaml(".github/ISSUE_TEMPLATE/config.yml").blank_issues_enabled).toBe(false);
    for (const f of ["bug", "feature", "standard-change", "docs"]) {
      const form = yaml(`.github/ISSUE_TEMPLATE/${f}.yml`);
      expect(form.name, f).toBeTruthy();
      expect(form.description, f).toBeTruthy();
      expect(form.body.length, f).toBeGreaterThan(1);
      for (const item of form.body) if (item.type !== "markdown") expect(item.id, f).toMatch(/^[a-z-]+$/);
    }
  });

  it("dependabot opens nothing while the repository is private", () => {
    for (const u of yaml(".github/dependabot.yml").updates) expect(u["open-pull-requests-limit"]).toBe(0);
  });

  it("the pull request template follows CONTRIBUTING.md: problem, change, evidence, format page, CLA", () => {
    const t = read(".github/pull_request_template.md");
    for (const h of ["## What problem this solves", "## What changed", "## Evidence", "## Format page", "## CLA", "CONTRIBUTING.md#sign-the-cla", ".github/cla/signatures.json"]) expect(t).toContain(h);
  });

  // A green run only meets the fakes: the level a change was tried at is said, in the template and in the rules.
  it("the template asks the level a change was tried at and what was not tried; the rules name the four levels", () => {
    const t = read(".github/pull_request_template.md");
    expect(t).toContain("- Tried at: coded | tried on the fakes | opened on a real machine | played to the end on a real machine");
    expect(t).toContain("- Not tried:");
    for (const f of ["AGENTS.md", "CONTRIBUTING.md"]) for (const level of ["tried on the fakes", "pened on a real machine", "layed to the end on a real machine"]) expect(read(f).replace(/\s+/g, " ")).toContain(level);
  });
});

describe("proposed rulesets", () => {
  const rulesets = JSON.parse(read("docs/oss/github-rulesets.proposed.json"));
  const RULES = new Set(["creation", "update", "deletion", "required_linear_history", "merge_queue", "required_deployments",
    "required_signatures", "pull_request", "required_status_checks", "non_fast_forward", "commit_message_pattern"]);

  it("are in the shape of the rulesets API", () => {
    expect(Array.isArray(rulesets)).toBe(true);
    for (const r of rulesets) {
      expect(typeof r.name).toBe("string");
      expect(["branch", "tag"]).toContain(r.target);
      expect(["active", "disabled", "evaluate"]).toContain(r.enforcement);
      expect(Array.isArray(r.conditions.ref_name.include)).toBe(true);
      expect(Array.isArray(r.bypass_actors)).toBe(true);
      for (const rule of r.rules) expect(RULES.has(rule.type), rule.type).toBe(true);
    }
  });

  it("require checks that the workflows really produce, squash only, through the merge queue", () => {
    const main = rulesets.find((r: any) => r.name === "main");
    const checks = main.rules.find((r: any) => r.type === "required_status_checks").parameters.required_status_checks.map((c: any) => c.context);
    const jobNames = new Set(workflows.flatMap((w) => Object.entries(w.doc.jobs).map(([id, j]: [string, any]) => j.name ?? id)));
    for (const c of checks) expect(jobNames.has(c), c).toBe(true);
    for (const c of checks) {
      const w = workflows.find((w) => Object.entries(w.doc.jobs).some(([id, j]: [string, any]) => (j.name ?? id) === c))!;
      expect(triggers(w.doc), `${c} must also run in the merge queue`).toContain("merge_group");
    }
    const pr = main.rules.find((r: any) => r.type === "pull_request").parameters;
    expect(pr.allowed_merge_methods).toEqual(["squash"]);
    expect(pr.require_code_owner_review).toBe(true);
    expect(main.rules.find((r: any) => r.type === "merge_queue").parameters.merge_method).toBe("SQUASH");
  });
});

describe("CI helpers", () => {
  it("lanes: prose only runs no code lane; the toolchain runs every lane", () => {
    expect(lanesFor(["docs/oss/CONTRIBUTION-FLOW.md", "README.md"])).toMatchObject({ code: false, engine: false, e2e: false });
    expect(lanesFor(["docs/standards/alta-chart-0.2.md"])).toMatchObject({ code: true, docs: true });
    expect(lanesFor(["engine/hooks/x.sh"])).toMatchObject({ code: true, engine: true, e2e: false });
    expect(lanesFor(["client/main.ts"])).toMatchObject({ code: true, e2e: true, engine: false });
    // The app the e2e specs drive, and the setup specs themselves.
    expect(lanesFor(["desktop/src/system/channels/ChannelPage.tsx"])).toMatchObject({ e2e: true });
    expect(lanesFor(["tests/setup-live/setup.spec.ts"])).toMatchObject({ e2e: true });
    expect(lanesFor([".github/workflows/cla.yml"])).toMatchObject({ workflows: true });
    expect(lanesFor(["registry/.github/workflows/pr.yml"])).toMatchObject({ workflows: true });
    expect(lanesFor(["registry/tools/check-pr.mjs"])).toMatchObject({ workflows: true });
    expect(Object.values(lanesFor(["package-lock.json"])).every(Boolean)).toBe(true);
    expect(Object.values(lanesFor([], true)).every(Boolean)).toBe(true);
  });

  it("DCO: a sign-off with the author's e-mail on every non-merge commit", () => {
    const c = (body: string, email = "a@example.com", parents = 1) => ({ sha: "f".repeat(40), author: "A", email, parents, body });
    expect(dcoFailures([c("Fix\n\nSigned-off-by: A <a@example.com>\n")])).toEqual([]);
    expect(dcoFailures([c("Fix\n\nSigned-off-by: A <A@Example.com>")])).toEqual([]);
    expect(dcoFailures([c("Fix\n")])[0].reason).toMatch(/no Signed-off-by/);
    expect(dcoFailures([c("Fix\n\nSigned-off-by: B <b@example.com>")])[0].reason).toMatch(/author's e-mail/);
    expect(dcoFailures([c("Merge", "a@example.com", 2)])).toEqual([]);
    expect(dcoFailures([c("Bump", "49699333+dependabot[bot]@users.noreply.github.com")])).toEqual([]);
  });

  it("DCO: reads the commits of a range from git", () => {
    const dir = mkdtempSync(join(tmpdir(), "alta-dco-"));
    const git = (...a: string[]) => execFileSync("git", a, { cwd: dir, encoding: "utf8", env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" } }).trim();
    git("init", "-q", "-b", "main");
    git("config", "user.name", "Test");
    git("config", "user.email", "test@example.com");
    git("config", "commit.gpgsign", "false");
    writeFileSync(join(dir, "a"), "1");
    git("add", "a"); git("commit", "-q", "-m", "base");
    const base = git("rev-parse", "HEAD");
    writeFileSync(join(dir, "a"), "2");
    git("commit", "-q", "-a", "-s", "-m", "signed");
    writeFileSync(join(dir, "a"), "3");
    git("commit", "-q", "-a", "-m", "unsigned");
    const commits = readCommits(base, git("rev-parse", "HEAD"), dir);
    expect(commits.map((x: any) => x.body.split("\n")[0])).toEqual(["unsigned", "signed"]);
    expect(dcoFailures(commits).map((f: any) => f.reason)).toEqual(["no Signed-off-by line"]);
  });
});

describe("CLA", () => {
  const c = (email: string, parents = 1) => ({ sha: "f".repeat(40), author: "A", email, parents, body: "Fix" });
  const entry = (email: string) => ({ login: "someone", email_sha256: emailHash(email), kind: "individual", version: "1.0", date: "2026-12-06" });
  it("passes a commit whose author signed (by the digest of the e-mail, case ignored), refuses one who did not", () => {
    expect(claFailures([c("A@Example.com")], [entry("a@example.com")])).toEqual([]);
    expect(claFailures([c("b@example.com")], [entry("a@example.com")])[0].reason).toMatch(/not signed the CLA/);
    expect(claFailures([c("b@example.com", 2)], [])).toEqual([]);
    expect(claFailures([c("49699333+dependabot[bot]@users.noreply.github.com")], [])).toEqual([]);
  });
  it("the signatures file never holds an address, and starts empty", () => {
    expect(signatureProblems(JSON.parse(read(".github/cla/signatures.json")))).toEqual([]);
    expect(signatureProblems([{ ...entry("a@example.com"), login: "a@example.com" }]).join()).toMatch(/never stored|login/);
    expect(signatureProblems([{ ...entry("a@example.com"), email: "a@example.com" }]).join()).toMatch(/unknown field email/);
  });
  it("the workflow is off until the owner turns it on, and the DCO workflow is archived", () => {
    expect(read(".github/workflows/cla.yml")).toContain("vars.CLA_CHECK_ENABLED == 'true'");
    expect(existsSync(join(ROOT, ".github/workflows/dco.yml"))).toBe(false);
    expect(read("CLA.md")).toMatch(/## Individual agreement[\s\S]*## Corporate agreement/);
  });
});

describe("deploy workflows (committed, not run)", () => {
  it("the docs deploy only from main of the public repository, from its environment, never on a pull request", () => {
    const w = yaml(".github/workflows/docs-deploy.yml");
    expect(Object.keys(w.on).sort()).toEqual(["push", "workflow_dispatch"]);
    expect(w.jobs.deploy.if).toContain("github.repository == 'altasystem-ai/alta'");
    expect(w.jobs.deploy.if).toContain("vars.DOCS_DEPLOY_ENABLED == 'true'");
    expect(w.jobs.deploy.environment).toBe("docs-deploy");
    expect(read(".github/workflows/docs-deploy.yml")).toContain("--project-name alta-docs");
  });
  it("the Mac app releases go to a draft on GitHub Releases of altasystem-ai/alta, and a local dist never publishes", () => {
    const eb = read("electron-builder.yml");
    expect(eb).toMatch(/publish:\n  - provider: github\n    owner: altasystem-ai\n    repo: alta\n    releaseType: draft/);
    expect(read("scripts/dist-mac.mjs")).toContain('"--publish", "never"');
  });
});

describe("texts a contributor reads", () => {
  const files = [
    ".github/pull_request_template.md", ".github/review/architect.md", ".changeset/README.md",
    "docs/oss/CONTRIBUTION-FLOW.md", "docs/oss/RELEASE-PROCESS.md", "docs/oss/github-settings.proposed.md",
  ];
  it("use no internal project names", () => {
    for (const f of files) expect(read(f), f).not.toMatch(/\bWP-?\d+|\blots?\b|HANDOFF|scratchpad/i);
  });
  it("link to files that exist", () => {
    for (const f of files.filter((f) => f.startsWith("docs/oss/"))) {
      for (const m of read(f).matchAll(/\]\((?!https?:)([^)#]+)\)/g)) {
        expect(() => readFileSync(join(ROOT, "docs/oss", m[1])), `${f} -> ${m[1]}`).not.toThrow();
      }
    }
  });
});
