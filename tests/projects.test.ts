// Projects (RFC 0029, alta-spaces-0.1 §6): the format (a space's projects, a project chart, the machine's document), the
// server's path rules and routes, the executor project.kit against the fake kit of tests/fakes/kits (the fake git copies
// it, the fake python3 plays its installer: nothing reaches the network), the checks project and project-kit, and the
// Alta tools project.list and project.read. In a temporary home with the fakes and ALTA_SANDBOX=1.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { calls, launchServer, sandboxEnv, type Running } from "./helpers/server";
import { MAX_PROJECTS, parseProjectInstanceId, projectInstanceId, projectPathProblem, projectsProblems, chartSegment } from "../core/projects/project";
import { endsOnQuestion, HEADLESS_NOTE, kitArgv, kitRun, kitTableProblems, kitTools, PROJECT_KITS, requestProblem, requestTitle, runTool } from "../core/projects/kits";
import { chartProjectProblems, projectMarkProblems } from "../core/projects/chart";
import { checkChart, type Chart } from "../core/charts/chart";
import { checkSpaces } from "../core/spaces/spaces";
import { objectId, parseObjectId, spaceRows, systemProblems } from "../core/system/document";
import { installPlan } from "../core/charts/plan";
import { bindingLines } from "../core/charts/needs";
import { readChartFolder } from "../packages/sdk/src/node";
import { EXECUTORS as CORE_EXECUTORS, executorTableProblems } from "../core/runs/executors";
import { paramProblems } from "../core/runs/inputs";
import { riskOf } from "../core/charts/risk";

const ROOT = join(import.meta.dirname, "..");
const env = sandboxEnv(undefined, { ALTA_KIT_SOURCE_ALTA_ARCHITECTURE: join(ROOT, "tests/fakes/kits/alta-architecture"), ALTA_CHARTS: join(ROOT, "examples/chart-module") });
Object.assign(process.env, env);
// The real path of the temporary home (on macOS /var is a link to /private/var): a project's path is real.
const HOME = realpathSync(env.ALTA_USER_HOME);
const json = (f: string) => JSON.parse(readFileSync(f, "utf8"));
const CHART = (): Chart => json(join(ROOT, "examples/chart-module/alta-architecture/chart.json"));
const edit = (c: Chart, f: (d: any) => void): Chart => { const d = structuredClone(c); f(d); return d; };
/** A git work tree in the temporary home (a .git folder is all the server reads). */
function repo(rel: string): string {
  const d = join(HOME, rel);
  mkdirSync(join(d, ".git"), { recursive: true });
  return d;
}

describe("the format", () => {
  const space = (projects: unknown[]) => ({ format: "alta.spaces/0.1", spaces: [{ id: "default", title: "This machine", createdAt: "2026-01-01T00:00:00Z" }, { id: "atelier", title: "Atelier", createdAt: "2026-01-01T00:00:00Z", projects }] });
  const p = (id: string, path: string) => ({ id, title: id, path, createdAt: "2026-12-14T11:00:00Z" });

  it("a space's projects: the id of a space id, once in a space, a path absolute, normal, never one inside another", () => {
    expect(checkSpaces(space([p("site", "/Users/me/code/site"), p("app", "/Users/me/code/app")]))).toEqual([]);
    const rules = (projects: unknown[], home?: string) => projectsProblems(space(projects).spaces, { home }).map(x => `${x.field}: ${x.msg}`);
    expect(rules([p("site", "/a/site"), p("site", "/a/other")])[0]).toMatch(/listed twice/);
    expect(rules([p("Site", "/a/site")])[0]).toMatch(/project id/);
    expect(rules([p("all", "/a/site")])[0]).toMatch(/reserved/);
    expect(rules([p("site", "code/site")])[0]).toMatch(/absolute/);
    expect(rules([p("site", "/a/../site")])[0]).toMatch(/no \. or \.\./);
    expect(rules([p("site", "/a/site"), p("app", "/a/site/app")])[0]).toMatch(/inside or around/);
    expect(rules([p("site", "/a/site"), p("app", "/a/site")])[0]).toMatch(/belongs to one project/);
    expect(rules([{ ...p("site", "/a/site"), owner: "me" }])[0]).toMatch(/unknown key/);
    expect(rules(Array.from({ length: MAX_PROJECTS + 1 }, (_, i) => p(`p${i}x`, `/a/p${i}`)))[0]).toMatch(/1 to 32/);
    expect(projectPathProblem("/Users/me", "/Users/me")).toMatch(/home folder itself/);
    expect(projectPathProblem("/Users", "/Users/me")).toMatch(/around the home/);
    expect(projectPathProblem("/opt/code", "/Users/me")).toMatch(/inside the owner's home/);
    expect(projectPathProblem("/Users/me/.openclaw/workspace", "/Users/me")).toMatch(/hidden folder/);
    expect(projectPathProblem("/Users/me/code/site", "/Users/me")).toBeUndefined();
  });

  it("a project instance's id and its objects' ids: <space>/<chart>@<project>, never in the machine scope", () => {
    expect(projectInstanceId("atelier", "alta-architecture", "site")).toBe("atelier/alta-architecture@site");
    expect(parseProjectInstanceId("atelier/alta-architecture@site")).toEqual({ space: "atelier", chart: "alta-architecture", project: "site" });
    expect(parseProjectInstanceId("atelier/alta-architecture")).toBeNull();
    expect(chartSegment("alta-architecture@site")).toEqual({ chart: "alta-architecture", project: "site" });
    const oid = objectId("mac", "atelier", "alta-architecture", "proof", "part/kit", "site");
    expect(oid).toBe("mac/atelier/alta-architecture@site/proof/part/kit");
    expect(parseObjectId(oid)).toMatchObject({ scope: "atelier", chart: "alta-architecture", project: "site", role: "part" });
    expect(parseObjectId("mac/machine/alta-architecture@site/proof/part/kit")).toBeNull();
  });

  it("the kits: a closed list, pinned, argv of plain words; the tools of the bound minds", () => {
    expect(kitTableProblems()).toEqual([]);
    expect(PROJECT_KITS["alta-architecture"].generated).toBe("agents-structure/docs/agent-registry.md");
    const k = PROJECT_KITS["alta-architecture"];
    expect(k.source).toEqual({ git: "https://github.com/altasystem-ai/alta-architecture.git", commit: "db6ee958a2adf3ed27e29d21e10f9626334e45ed" });
    expect(kitArgv(k.install, { kit: "/k", path: "/p" })).toEqual(["python3", "/k/scripts/install", "/p", "--apply"]);
    expect(kitTools(k, ["codex", "claude", "codex", "gemini"])).toEqual(["codex", "claude-code", "gemini-cli"]);
  });

  it("the example chart passes; a project chart holds no agent, names a kit of the list, and minds of kind mind", () => {
    expect(checkChart(CHART(), { files: readChartFolder(join(ROOT, "examples/chart-module/alta-architecture")), folder: "alta-architecture" } as never)).toEqual([]);
    const rules = (c: Chart) => chartProjectProblems(c as never).map(x => x.rule);
    expect(rules(CHART())).toEqual([]);
    expect(rules(edit(CHART(), d => { d.flows = ["flows/nightly"]; }))).toEqual(["chart.project-scope"]);
    expect(rules(edit(CHART(), d => { d.space.roles = { dev: "x" }; }))).toEqual(["chart.project-scope"]);
    expect(rules(edit(CHART(), d => { d.parts.push({ id: "other", do: "skill.install", args: {} }); }))).toEqual(["chart.project-scope"]);
    expect(rules(edit(CHART(), d => { d.parts[0].args.kit = "nope"; }))).toEqual(["chart.project-kit"]);
    expect(rules(edit(CHART(), d => { d.parts[0].args.minds = ["need:missing"]; }))).toEqual(["chart.project-kit"]);
    expect(rules(edit(CHART(), d => { d.parts[0].args.minds = ["need:mind", "need:mind"]; }))).toEqual(["chart.project-kit"]);
    // A chart of space scope never names project.kit.
    expect(rules(edit(CHART(), d => { d.space = { scope: "space" }; }))).toEqual(["chart.project-scope"]);
    // The scope project on a kind other than module or content: chart.space.
    const agent = json(join(ROOT, "examples/chart-agent/social-posts/chart.json"));
    expect(checkChart(edit(agent, d => { d.space.scope = "project"; }) as never, {} as never).some(p => /\(chart\.space\)/.test(String(p)))).toBe(true);
    expect(projectMarkProblems("README.md", "In {{project_path}}", true).map(x => x.rule)).toEqual(["chart.project-mark"]);
    expect(projectMarkProblems("README.md", "In {{project_title}}", true)).toEqual([]);
    expect(projectMarkProblems("README.md", "In {{project_title}}", false).map(x => x.rule)).toEqual(["chart.project-mark"]);
  });

  it("the install plan: the step project after consent, the part's arguments filled, no runtime binding", () => {
    const b = (need: string, provider: string) => ({ need, kind: "mind", status: "bound", provider, candidates: [provider] });
    const plan = installPlan(CHART() as never, { values: {}, bindings: { mind: b("mind", "claude"), "mind-second": b("mind-second", "codex") }, space: "atelier", project: "site" } as never) as any;
    const ids = plan.install.steps.map((s: any) => s.id);
    expect(ids.indexOf("project")).toBe(ids.indexOf("consent") + 1);
    expect(plan.install.steps.find((s: any) => s.id === "project").check).toEqual({ type: "project", space: "atelier", project: "site" });
    const kit = plan.install.steps.find((s: any) => s.id === "part-kit");
    expect(kit.run).toMatchObject({ do: "project.kit", args: { kit: "alta-architecture", minds: "claude,codex", chart: "alta-architecture", space: "atelier", project: "site" } });
    expect(kit.check).toMatchObject({ type: "project-kit", kit: "alta-architecture", space: "atelier", project: "site" });
    expect(ids.some((x: string) => x.startsWith("part-bind"))).toBe(false);
  });

  it("the consent's lines: a second mind bound to the same subscription says it is optional, in English and French", () => {
    const b = (need: string, optional: boolean) => ({ need, kind: "mind", status: "bound", provider: "claude", candidates: ["claude", "codex", "gemini"], optional });
    expect(bindingLines({ mind: b("mind", false), "mind-second": b("mind-second", true) } as never)).toEqual({
      en: ["- Thinking with the Claude subscription, a strong model · change", "- Thinking with the Claude subscription, a strong model (optional) · change"],
      fr: ["- Réflexion avec l'abonnement Claude, un modèle fort · changer", "- Réflexion avec l'abonnement Claude, un modèle fort (facultatif) · changer"],
    });
    const plan = installPlan(CHART() as never, { values: {}, bindings: { mind: b("mind", false), "mind-second": b("mind-second", true) }, space: "atelier", project: "site" } as never) as any;
    const hint = plan.install.steps.find((s: any) => s.id === "consent").hint;
    expect(hint.en).toContain("- Thinking with the Claude subscription, a strong model · change\n- Thinking with the Claude subscription, a strong model (optional) · change\n");
    expect(hint.fr).toContain("- Réflexion avec l'abonnement Claude, un modèle fort · changer\n- Réflexion avec l'abonnement Claude, un modèle fort (facultatif) · changer\n");
  });

  it("the machine's document: a space's projects with their axes, a release's project, never a path", () => {
    const rows = spaceRows([{ id: "atelier", title: "Atelier", projects: [{ id: "site", title: "Site" }, { id: "app", title: "App" }] }],
      [{ chart: "alta-architecture", space: "atelier", project: "site", sync: "synced", health: "degraded" }], [CHART() as never]);
    expect(rows.find(r => r.id === "atelier")!.projects).toEqual([{ id: "site", title: "Site", sync: "synced", health: "degraded" }, { id: "app", title: "App", sync: "unknown", health: "unknown" }]);
    const doc = json(join(ROOT, "examples/spaces/_refused/system.project-path.json"));
    expect(systemProblems(doc).map(p => p.rule)).toEqual(["system.project"]);
    delete doc.spaces[1].projects[0].path;
    expect(systemProblems(doc)).toEqual([]);
    doc.releases[0].project = "nope";
    expect(systemProblems(doc).map(p => p.rule)).toContain("system.project");
  });
});

describe("the projects of a space on the server (store)", () => {
  let ST: any;
  beforeAll(async () => {
    ST = await import("../server/spaces/store.mjs" as any);
    ST.addSpace({ id: "atelier", title: "Atelier" }, HOME);
    ST.addSpace({ id: "studio", title: "Studio" }, HOME);
  });
  const reason = (f: () => unknown) => { try { f(); return "ok"; } catch (e: any) { return `${e.status} ${e.body?.reason ?? e.body?.error}`; } };

  it("adds a project whose folder is a real git work tree inside the home; reads it, writes nothing in it", () => {
    const site = repo("code/site");
    const r = ST.addProject("atelier", { id: "site", title: " Site ", path: site }, HOME);
    expect(r.project).toMatchObject({ id: "site", title: "Site", path: site });
    expect(ST.projectOf("atelier", "site", HOME).path).toBe(site);
    expect(existsSync(join(site, "agents-structure"))).toBe(false);
    // The machine's document reads ids and titles only.
    expect(ST.spacesOfDocument(HOME).find((s: any) => s.id === "atelier").projects).toEqual([{ id: "site", title: "Site" }]);
  });

  it("refuses a link, a folder that is no git work tree, the home, a hidden folder, outside the home, a path taken", () => {
    const real = repo("code/real");
    symlinkSync(real, join(HOME, "code/link"));
    expect(reason(() => ST.addProject("atelier", { id: "link", title: "L", path: join(HOME, "code/link") }, HOME))).toBe("400 ProjectPathRefused");
    mkdirSync(join(HOME, "code/plain"), { recursive: true });
    expect(reason(() => ST.addProject("atelier", { id: "plain", title: "P", path: join(HOME, "code/plain") }, HOME))).toBe("400 ProjectPathRefused");
    mkdirSync(join(HOME, ".git"), { recursive: true });
    expect(reason(() => ST.addProject("atelier", { id: "home", title: "H", path: HOME }, HOME))).toBe("400 ProjectPathRefused");
    repo(".local/share/alta/x");
    expect(reason(() => ST.addProject("atelier", { id: "hidden", title: "H", path: join(HOME, ".local/share/alta/x") }, HOME))).toBe("400 ProjectPathRefused");
    expect(reason(() => ST.addProject("atelier", { id: "out", title: "O", path: "/tmp" }, HOME))).toBe("400 ProjectPathRefused");
    expect(reason(() => ST.addProject("atelier", { id: "rel", title: "R", path: "code/site" }, HOME))).toBe("400 ProjectPathRefused");
    // The same folder, one inside it or one around it, in this space or another: taken.
    expect(reason(() => ST.addProject("studio", { id: "site", title: "S", path: join(HOME, "code/site") }, HOME))).toBe("409 ProjectPathTaken");
    repo("code/site/sub");
    expect(reason(() => ST.addProject("atelier", { id: "sub", title: "S", path: join(HOME, "code/site/sub") }, HOME))).toBe("409 ProjectPathTaken");
    expect(reason(() => ST.addProject("atelier", { id: "code", title: "C", path: repo("code") }, HOME))).toBe("409 ProjectPathTaken");
    expect(reason(() => ST.addProject("atelier", { id: "site", title: "S", path: real }, HOME))).toBe("409 ProjectExists");
    expect(reason(() => ST.addProject("atelier", { id: "Bad", title: "S", path: real }, HOME))).toMatch(/^400/);
    expect(reason(() => ST.addProject("nowhere", { id: "x1", title: "S", path: real }, HOME))).toMatch(/^404/);
  });

  it("renames a project; its removal plan lists its instances first and keeps the folder; a stale digest is refused", () => {
    expect(ST.renameProject("atelier", "site", "Site vitrine", HOME).project.title).toBe("Site vitrine");
    repo("code/app");
    ST.addProject("atelier", { id: "app", title: "App", path: join(HOME, "code/app") }, HOME);
    const { plan } = ST.projectRemovePlan("atelier", "app", HOME);
    expect(plan).toMatchObject({ project: { id: "app", title: "App" }, instances: [], steps: [{ id: "leave", do: "project.leave", folder: "kept" }] });
    expect(reason(() => ST.removeProject("atelier", "app", "0".repeat(64), HOME))).toBe("409 Stale");
    expect(ST.removeProject("atelier", "app", plan.digest, HOME)).toEqual({ removed: { space: "atelier", id: "app" } });
    expect(existsSync(join(HOME, "code/app/.git"))).toBe(true);
    expect(ST.projectOf("atelier", "app", HOME)).toBeUndefined();
  });
});

describe("the kit in a project: project.kit, the checks, the Alta tools", () => {
  let EX: any, CHK: any, TOOLS: any[], site: string;
  const tool = (name: string) => TOOLS.find(t => t.name === name);
  const ctx = (space = "atelier") => ({ home: HOME, space, chart: "cto", instance: `${space}/cto`, now: new Date() });
  const refusal = async (p: Promise<unknown>) => { try { await p; return "ok"; } catch (e: any) { return e.code; } };

  beforeAll(async () => {
    EX = (await import("../server/exec/project-kit.mjs" as any)).default;
    CHK = await import("../server/checks/index.mjs" as any);
    TOOLS = (await import("../server/alta-mcp/tools/projects.mjs" as any)).default;
    site = join(HOME, "code/site");
    // The spaces and the project this block reads, as the store's tests leave them: made here when this block runs
    // without them (`vitest -t`), kept as they are when the store's tests ran first.
    const ST = await import("../server/spaces/store.mjs" as any);
    for (const s of [{ id: "atelier", title: "Atelier" }, { id: "studio", title: "Studio" }])
      if (!ST.spacesOfDocument(HOME).some((x: any) => x.id === s.id)) ST.addSpace(s, HOME);
    if (!ST.projectOf("atelier", "site", HOME)) ST.addProject("atelier", { id: "site", title: "Site vitrine", path: repo("code/site") }, HOME);
  });

  it("validates its arguments; its plan card names the project by its title, in English and French, never its path", async () => {
    expect(EX.validate({ kit: "nope", project: "site", space: "atelier" })).toEqual(expect.arrayContaining([expect.stringMatching(/^kit:/)]));
    expect(EX.validate({ kit: "alta-architecture", project: "nope", space: "atelier" })).toEqual([expect.stringMatching(/no project nope/)]);
    expect(EX.validate({ kit: "alta-architecture", project: "site", space: "atelier", minds: "claude", chart: "alta-architecture" })).toEqual([]);
    const a = { kit: "alta-architecture", project: "site", space: "atelier", minds: "claude,codex" };
    const card = EX.plan(a, await EX.probe(a));
    expect(card.title).toEqual({ en: "Install the development team in Site vitrine", fr: "Installer l'équipe de développement dans Site vitrine" });
    expect(card.body.en).toBe("Installs the development team in Site vitrine: 4 agents, their skills, a check before each commit. Nothing already changed in the folder is replaced. Version 4.2.1, from its pinned source.");
    expect(card.body.fr).toMatch(/^Installe l'équipe de développement dans Site vitrine : 4 agents, leurs compétences, une vérification avant chaque commit\. Rien de ce qui a déjà été modifié dans le dossier n'est remplacé\./);
    expect(JSON.stringify(card)).not.toContain(site);
    expect(card.items.map((i: any) => i.name.en)).toContain("the team's tools: claude-code, codex");
  });

  it("runs: fetches the kit once from its pinned commit (here the fake kit), installs, sets the hooks path, seeds the tools, generates, checks", async () => {
    const r = await EX.run({ kit: "alta-architecture", project: "site", space: "atelier", minds: "codex,claude" }, { log: () => {} });
    expect(r).toEqual({ ok: true, kit: "alta-architecture", version: "4.2.1", tools: ["codex", "claude-code"] });
    // Alta's own folders are under the home as the server is given it (ALTA_USER_HOME, not resolved), while a
    // project's path is real: on macOS the two differ (/var and /tmp are links to /private/...).
    const kitDir = join(env.ALTA_USER_HOME, ".local/share/alta/kits/alta-architecture/db6ee958a2adf3ed27e29d21e10f9626334e45ed");
    expect(readFileSync(join(kitDir, ".alta-kit"), "utf8").trim()).toBe("db6ee958a2adf3ed27e29d21e10f9626334e45ed");
    expect(json(join(site, "agents-structure/.alta.json")).version).toBe("4.2.1");
    expect(json(join(site, "agents-structure/adapters/tools.json")).tools).toEqual(["codex", "claude-code"]);
    expect(readFileSync(join(site, ".git/fake-hooksPath"), "utf8").trim()).toBe("agents-structure/hooks");
    const c = calls(env.ALTA_USER_HOME);
    expect(c.filter(x => x.bin === "git" && x.argv[0] === "clone")).toHaveLength(1);
    expect(c.some(x => x.bin === "git" && x.argv.join(" ").includes("github.com"))).toBe(false);
    expect(c.find(x => x.bin === "python3" && x.argv[0].endsWith("scripts/install"))!.argv).toEqual([join(kitDir, "scripts/install"), site, "--apply"]);
  });

  it("runs again: the kit is not fetched twice, and a tool list the project changed is its own", async () => {
    const f = join(site, "agents-structure/adapters/tools.json");
    writeFileSync(f, JSON.stringify({ tools: ["opencode"] }, null, 2) + "\n");
    const r = await EX.run({ kit: "alta-architecture", project: "site", space: "atelier", minds: "claude" }, { log: () => {} });
    expect(r).toMatchObject({ ok: true, version: "4.2.1" });
    expect(r.tools).toBeUndefined();
    expect(json(f).tools).toEqual(["opencode"]);
    expect(calls(env.ALTA_USER_HOME).filter(x => x.bin === "git" && x.argv[0] === "clone")).toHaveLength(1);
    expect((await EX.probe({ kit: "alta-architecture", project: "site", space: "atelier" }))).toMatchObject({ fetched: true, there: true, version: "4.2.1" });
  });

  it("the checks: project (a git work tree) and project-kit (the marker and the kit's own check); never the path", async () => {
    const run = (c: any) => CHK.runCheck(c, { home: HOME });
    expect(await run({ type: "project", space: "atelier", project: "site" })).toMatchObject({ status: "pass" });
    expect(await run({ type: "project", space: "studio", project: "site" })).toMatchObject({ status: "fail" });
    const kit = await run({ type: "project-kit", kit: "alta-architecture", space: "atelier", project: "site" });
    expect(kit).toMatchObject({ status: "pass" });
    expect(JSON.stringify(kit)).not.toContain(site);
    // The fake adapter's note no longer matches the tool list: the kit's check fails.
    writeFileSync(join(site, "agents-structure/adapters/tools.json"), JSON.stringify({ tools: ["codex"] }) + "\n");
    expect(await run({ type: "project-kit", kit: "alta-architecture", space: "atelier", project: "site" })).toMatchObject({ status: "fail" });
    repo("code/bare");
    ST2().addProject("atelier", { id: "bare", title: "Bare", path: join(HOME, "code/bare") }, HOME);
    expect(await run({ type: "project-kit", kit: "alta-architecture", space: "atelier", project: "bare" })).toMatchObject({ status: "fail" });
  });

  it("a failure says the kit's own ERROR line and the files it names, relative to the folder, never a path outside it, in English and French", async () => {
    const { kitFailure } = await import("../server/exec/project-kit.mjs" as any);
    const what = { en: "the kit's adapter", fr: "la génération des fichiers de l'équipe" };
    const blocked = kitFailure({ code: 2, stdout: `ERROR: these files exist and were not generated by the adapters. Nothing was written.\n   CLAUDE.md\n   ${site}/.claude/agents/reviewer.md\nFirst spread their content across the sources in agents-structure/\n`, stderrTail: [] }, site, "Site vitrine", what);
    expect(blocked.error).toBe("the kit's adapter: these files exist and were not generated by the adapters. Nothing was written. (CLAUDE.md, .claude/agents/reviewer.md)");
    expect(blocked.message.en).toBe("Files of Site vitrine not written by the team are in the way: CLAUDE.md, .claude/agents/reviewer.md. Nothing was replaced. Move their content into the team's sources (agents-structure/), set them aside, then run the install again.");
    expect(blocked.message.fr).toMatch(/^Des fichiers de Site vitrine qui ne viennent pas de l'équipe bloquent : CLAUDE\.md, \.claude\/agents\/reviewer\.md\. Rien n'a été remplacé\./);
    // A traceback on standard error: its last line, any path outside the folder hidden.
    const crash = kitFailure({ code: 1, stdout: "", stderrTail: ["Traceback (most recent call last):", `  File "${HOME}/.local/share/alta/kits/x/generate.py", line 3`, `PermissionError: [Errno 13] Permission denied: '/etc/x' in ${site}/agents-structure`] }, site, "Site vitrine", what);
    expect(crash.error).toBe("the kit's adapter: PermissionError: [Errno 13] Permission denied: '…' in agents-structure");
    expect(crash.message).toEqual({ en: "The kit's adapter failed in Site vitrine: PermissionError: [Errno 13] Permission denied: '…' in agents-structure.", fr: "La génération des fichiers de l'équipe a échoué dans Site vitrine : PermissionError: [Errno 13] Permission denied: '…' in agents-structure." });
    expect(JSON.stringify([blocked, crash])).not.toContain(HOME);
    // Nothing said: the exit code.
    expect(kitFailure({ code: 3, stdout: "", stderrTail: [] }, site, "Site vitrine", what).error).toBe("the kit's adapter: ended with 3");
  });

  it("a team installed and never generated: the check fails and the probe says it is not there, so the step runs again", async () => {
    const registry = join(site, "agents-structure/docs/agent-registry.md");
    const kept = readFileSync(registry, "utf8");
    const { rmSync } = await import("node:fs");
    rmSync(registry);
    const a = { kit: "alta-architecture", project: "site", space: "atelier" };
    expect(await EX.probe(a)).toMatchObject({ there: false, version: "4.2.1" });
    expect(await CHK.runCheck({ type: "project-kit", ...a }, { home: HOME })).toEqual({ status: "fail", detail: "alta-architecture is in Site vitrine but its team is not generated yet" });
    writeFileSync(registry, kept);
    expect(await EX.probe(a)).toMatchObject({ there: true });
  });

  it("project.list: the projects of the token's space, their kit and instances; never a path", async () => {
    const r = await tool("project_list").handler(ctx(), {});
    expect(r.projects.find((p: any) => p.id === "site")).toEqual({ id: "site", title: "Site vitrine", kit: { id: "alta-architecture", version: "4.2.1" }, instances: [] });
    expect(JSON.stringify(r)).not.toContain(HOME);
    expect((await tool("project_list").handler(ctx("studio"), {})).projects).toEqual([]);
    expect(await refusal(tool("project_list").handler({ home: HOME, chart: "x" }, {}))).toBe("NoSpace");
  });

  it("project.read: the kit's folders only, a report and the questions, git; another space's project is not found; a secret is never returned", async () => {
    const read = (args: any, space = "atelier") => tool("project_read").handler(ctx(space), args);
    expect((await read({ project: "site", what: "backlog" })).backlog.text).toMatch(/The first task/);
    expect((await read({ project: "site", what: "models" })).models.text).toMatch(/orchestrator/);
    const reports = join(site, "agents-structure/workspace/reports");
    writeFileSync(join(reports, "t1.md"), "# Add the contact page\n\n- Status: done\n- What was done (3 lines at most): the page\n- Questions or points to decide: which address to show?\n- Proposed lessons: none\n");
    writeFileSync(join(reports, "t2.md"), "# Fix the footer\n\n- Status: done\n- Questions or points to decide: none\n");
    const list = await read({ project: "site", what: "reports" });
    expect(list.reports.map((r: any) => r.title).sort()).toEqual(["Add the contact page", "Fix the footer"]);
    expect((await read({ project: "site", what: "reports", report: "t1.md" })).report.text).toMatch(/contact page/);
    expect((await read({ project: "site", what: "questions" })).questions).toEqual([expect.objectContaining({ report: "t1.md", text: "which address to show?" })]);
    // A secret-looking file is refused; a secret-looking name is not even listed.
    writeFileSync(join(site, "agents-structure/workspace/decisions.md"), "# Decisions\n\napi_key = sk-abcdef123456\n");
    expect(await refusal(read({ project: "site", what: "decisions" }))).toBe("Secret");
    writeFileSync(join(reports, "password-reset.md"), "# Reset\n");
    expect((await read({ project: "site", what: "reports" })).reports.map((r: any) => r.name)).not.toContain("password-reset.md");
    // A report outside the list's folder by a link is not read.
    symlinkSync("/etc/hosts", join(reports, "hosts.md"));
    expect((await read({ project: "site", what: "reports" })).reports.map((r: any) => r.name)).not.toContain("hosts.md");
    writeFileSync(join(site, ".git/fake-log"), "Add the contact page\nFix the footer\n");
    expect((await read({ project: "site", what: "git" })).git).toEqual({ branch: "main", commits: ["Add the contact page", "Fix the footer"], clean: true });
    expect(await refusal(read({ project: "site", what: "backlog" }, "studio"))).toBe("NotFound");
    expect(await refusal(read({ project: "bare", what: "backlog" }))).toBe("NoKit");
    expect(JSON.stringify(await read({ project: "site", what: "reports" }))).not.toContain(HOME);
  });
});

let st: any;
const ST2 = () => st;
beforeAll(async () => { st = await import("../server/spaces/store.mjs" as any); });

describe("the routes of a space's projects and the charts of a project", () => {
  let srv: Running, demo: Running;
  const H = (s: Running) => ({ "X-Alta-Token": "test-token", Origin: s.base, "Content-Type": "application/json" });
  const get = async (s: Running, path: string) => { const r = await fetch(s.base + path, { headers: H(s) }); return { status: r.status, body: await r.json() as any }; };
  const post = async (s: Running, path: string, body: unknown) => { const r = await fetch(s.base + path, { method: "POST", headers: H(s), body: JSON.stringify(body) }); return { status: r.status, body: await r.json() as any }; };
  const checkKey = (c: any) => JSON.stringify(Object.keys(c).sort().reduce((o: any, k) => ({ ...o, [k]: c[k] }), {}));
  /** The served game, its checks read again (at most once every 2 s), with the install quest of `instance`. */
  const fresh = async (instance: string) => { await new Promise(ok => setTimeout(ok, 2100)); return (await get(srv, `/api/game?fresh=1&install=${encodeURIComponent(instance)}`)).body; };
  /** One step planned, agreed and waited for: the run at its end. */
  const runStep = async (uid: string, id: string) => {
    const p = await post(srv, "/api/runs/plan", { quest: uid, step: id, values: {} });
    expect(p.status, `${id}: ${JSON.stringify(p.body)}`).toBe(200);
    const r = await post(srv, "/api/runs/run", { planId: p.body.planId, agree: true });
    expect(r.status, `${id}: ${JSON.stringify(r.body)}`).toBe(200);
    let run = r.body;
    for (let i = 0; i < 400 && !["ok", "failed", "error", "cancelled"].includes(run?.state); i++) { await new Promise(ok => setTimeout(ok, 50)); run = (await get(srv, `/api/runs/${r.body.id}`)).body; }
    return run;
  };
  /** The action steps whose proof does not hold, run in order as `alta install` drives them: the ids of those that ran. */
  const drive = async (uid: string, instance: string, expectOk = true) => {
    let g = await fresh(instance);
    const q = g.game.branches.flatMap((b: any) => b.quests).find((x: any) => x.uid === uid);
    expect(q, JSON.stringify(g.game.branches.flatMap((b: any) => b.quests.map((x: any) => x.uid)))).toBeDefined();
    const ran: string[] = [];
    for (const s of q.steps.filter((x: any) => x.run && x.kind !== "check")) {
      if (s.check && g.checks?.[checkKey(s.check)]?.status === "pass") continue;
      const run = await runStep(uid, s.id);
      ran.push(s.id);
      if (expectOk) expect(run.state, `${s.id}: ${JSON.stringify(run).slice(0, 600)}`).toBe("ok");
      else if (run.state !== "ok") return { ran, run, game: g };
      g = await fresh(instance);
    }
    return expectOk ? ran : { ran, game: g };
  };
  let home: string;
  beforeAll(async () => {
    const e = sandboxEnv(undefined, { ALTA_CHARTS: join(ROOT, "examples/chart-module"), ALTA_KIT_SOURCE_ALTA_ARCHITECTURE: join(ROOT, "tests/fakes/kits/alta-architecture") });
    home = realpathSync(e.ALTA_USER_HOME);
    srv = await launchServer(["--allow-install", "--allow-setup"], { env: e, home: e.ALTA_USER_HOME });
    const d = sandboxEnv();
    demo = await launchServer(["--demo"], { env: d, home: d.ALTA_USER_HOME });
  }, 60000);
  afterAll(() => { srv?.stop(); demo?.stop(); });

  it("adds, lists (with its path, for the owner's page), renames and removes a project; the document never says the path", async () => {
    expect((await post(srv, "/api/spaces", { id: "atelier", title: "Atelier" })).status).toBe(201);
    mkdirSync(join(home, "code/site/.git"), { recursive: true });
    const add = await post(srv, "/api/spaces/atelier/projects", { id: "site", title: "Site", path: join(home, "code/site") });
    expect(add).toMatchObject({ status: 201, body: { project: { id: "site", title: "Site", path: join(home, "code/site") } } });
    expect((await post(srv, "/api/spaces/atelier/projects", { id: "again", title: "Again", path: join(home, "code/site") })).body.reason).toBe("ProjectPathTaken");
    expect((await post(srv, "/api/spaces/atelier/projects", { id: "home", title: "Home", path: home })).body.reason).toBe("ProjectPathRefused");
    const list = await get(srv, "/api/spaces/atelier/projects");
    expect(list.body.projects).toEqual([expect.objectContaining({ id: "site", path: join(home, "code/site"), instances: [] })]);
    expect((await post(srv, "/api/spaces/atelier/projects/site/title", { title: "Site vitrine" })).body.project.title).toBe("Site vitrine");
    let space: any;
    for (let i = 0; i < 40 && space?.projects?.[0]?.title !== "Site vitrine"; i++) {
      space = (await get(srv, "/api/system")).body?.spaces?.find((s: any) => s.id === "atelier");
      if (space?.projects?.[0]?.title !== "Site vitrine") await new Promise(ok => setTimeout(ok, 250));
    }
    expect(space.projects).toEqual([{ id: "site", title: "Site vitrine", sync: "unknown", health: "unknown" }]);
    expect(JSON.stringify((await get(srv, "/api/system")).body)).not.toContain(join(home, "code/site"));
  });

  it("a project chart: 400 ProjectMissing without a project, 404 for a project the space lacks, its plan with one", async () => {
    expect((await post(srv, "/api/charts/template", { id: "alta-architecture", space: "atelier" })).body.reason).toBe("ProjectMissing");
    expect((await post(srv, "/api/charts/template", { id: "alta-architecture", space: "atelier", project: "nope" })).status).toBe(404);
    const t = await post(srv, "/api/charts/template", { id: "alta-architecture", space: "atelier", project: "site" });
    expect(t.status).toBe(200);
    expect(t.body).toMatchObject({ space: "atelier", project: "site" });
    expect(t.body.plan.install.steps.map((s: any) => s.id)).toContain("project");
    // The role cto is missing in the space: the install is blocked, nothing written.
    expect((await post(srv, "/api/charts/install", { id: "alta-architecture", space: "atelier", project: "site" })).status).toBeGreaterThanOrEqual(400);
    expect(existsSync(join(home, ".local/state/alta/spaces/atelier/projects/site/charts/alta-architecture/release.json"))).toBe(false);
    const cat = (await get(srv, "/api/charts?space=atelier")).body.charts.find((c: any) => c.id === "alta-architecture");
    expect(cat).toMatchObject({ scope: "project", projects: [], blocked: { state: "Blocked", reason: "RoleMissing" } });
    // The catalog of one project: the same rows, a project chart not installed there.
    const one = await get(srv, "/api/charts?space=atelier&project=site");
    expect(one.status).toBe(200);
    expect(one.body.charts.find((c: any) => c.id === "alta-architecture")).toMatchObject({ scope: "project", projects: [] });
    expect(one.body.charts.find((c: any) => c.id === "alta-architecture").installed).toBeUndefined();
  });

  it("installs the chart in the project through the routes, end to end, once the space has its technical lead (the role cto)", async () => {
    // The space's technical lead: the chart cto's release in the space (its kept chart.json holds the role cto).
    const rec = join(home, ".local/state/alta/spaces/atelier/charts/cto");
    mkdirSync(join(rec, "releases"), { recursive: true });
    writeFileSync(join(rec, "release.json"), JSON.stringify({ chart: "cto", version: "0.1.0", revision: 1, installedAt: "2026-01-01T00:00:00.000Z", conditions: {}, folder: join(ROOT, "modules/cto"), space: "atelier" }));
    writeFileSync(join(rec, "releases", "1.json"), JSON.stringify({ chart: "cto", revision: 1, version: "0.1.0", date: "2026-01-01T00:00:00.000Z", reason: "install" }));
    // A project of its own (the removal below removes the project site, which then holds no instance).
    mkdirSync(join(home, "code/app/.git"), { recursive: true });
    expect((await post(srv, "/api/spaces/atelier/projects", { id: "app", title: "App", path: join(home, "code/app") })).status).toBe(201);
    const cat = (await get(srv, "/api/charts?space=atelier")).body.charts.find((c: any) => c.id === "alta-architecture");
    expect(cat.blocked).toBeUndefined();
    // Claude is signed in already (the fake claude reads this file).
    writeFileSync(join(home, ".fake-claude-login"), "signed in\n");
    const consent = await post(srv, "/api/charts/consent", { id: "alta-architecture", space: "atelier", project: "app" });
    expect(consent.status, JSON.stringify(consent.body)).toBe(200);
    const uid = "core.atelier.alta-architecture@app.install";
    expect(consent.body.quest).toBe(uid);
    expect((await post(srv, "/api/charts/answer", { id: "alta-architecture", space: "atelier", project: "app", need: "mind", provider: "claude" })).status).toBe(200);
    // As `alta install` drives it: each action step whose proof does not hold yet, planned, agreed, run to its end.
    const ran = await drive(uid, "atelier/alta-architecture@app") as string[];
    expect(ran).toContain("part-kit");
    expect(json(join(home, "code/app/agents-structure/.alta.json")).version).toBe("4.2.1");
    expect(json(join(home, "code/app/agents-structure/adapters/tools.json")).tools).toEqual(["claude-code"]);
  });

  it("a generation refused by a CLAUDE.md of the project's own: the CLI and the run journal say why, the release is recorded, not installed; set aside, alta upgrade --space --project runs the kit again", async () => {
    const { install } = await import("../tools/cli/src/release");
    const cli = () => { const o = { text: "" }; const w = (x: string) => { o.text += x + "\n"; }; return { o, io: { out: w, err: w, cwd: ROOT } }; };
    // Alta OS is installed on this machine (the chart requires it): its release in the machine scope.
    const os = join(home, ".local/state/alta/charts/alta-os");
    mkdirSync(join(os, "releases"), { recursive: true });
    writeFileSync(join(os, "release.json"), JSON.stringify({ chart: "alta-os", version: "0.9.0", revision: 1, installedAt: "2026-01-01T00:00:00.000Z", conditions: {}, folder: join(ROOT, "engine"), space: "machine" }));
    writeFileSync(join(os, "releases", "1.json"), JSON.stringify({ chart: "alta-os", revision: 1, version: "0.9.0", date: "2026-01-01T00:00:00.000Z", reason: "install" }));
    const web = join(home, "code/web");
    mkdirSync(join(web, ".git"), { recursive: true });
    writeFileSync(join(web, "CLAUDE.md"), "# Notes of my own\n");
    expect((await post(srv, "/api/spaces/atelier/projects", { id: "web", title: "Web shop", path: web })).status).toBe(201);
    const o = { space: "atelier", project: "web", yes: true, server: srv.base, timeout: 60 };
    let c = cli();
    expect(await install("alta-architecture", o, c.io), c.o.text).toBe(1);
    expect(c.o.text).toContain("part-kit: Install Development team 4.2.1 in the project Web shop");
    expect(c.o.text).toContain("failed: Files of Web shop not written by the team are in the way: CLAUDE.md. Nothing was replaced.");
    expect(c.o.text).toContain("release alta-architecture 0.1.0, revision 1 in atelier, project web: recorded, not installed");
    expect(c.o.text).toContain("`alta upgrade alta-architecture --space atelier --project web --yes` runs its steps again");
    expect(c.o.text).not.toContain(home);
    // The run journal keeps why it stopped, the project's folder never named.
    const journal = readFileSync(join(home, ".local/share/alta/world/logs/runs.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l));
    const end = journal.filter(e => e.executor === "project.kit" && e.event === "end").at(-1);
    expect(end).toMatchObject({ state: "failed", error: "the kit's adapter: these files exist and were not generated by the adapters. Nothing was written. (CLAUDE.md)" });
    // The installer ran (its marker is there), the team was never generated: the proof fails, so a new run generates it.
    expect(existsSync(join(web, "agents-structure/.alta.json"))).toBe(true);
    const g = await fresh("atelier/alta-architecture@web");
    const proof = Object.entries(g.checks).find(([k]) => k.includes('"project-kit"') && k.includes('"project":"web"'))?.[1];
    expect(proof).toMatchObject({ status: "fail", detail: "alta-architecture is in Web shop but its team is not generated yet" });
    // Asked again: recorded, not working, never "installed".
    c = cli();
    expect(await install("alta-architecture", o, c.io)).toBe(1);
    expect(c.o.text).toContain("alta-architecture 0.1.0 is recorded in atelier, project web (revision 1) but does not work yet (health: degraded)");
    expect(c.o.text).not.toMatch(/is installed/);
    // The owner sets the file aside; the upgrade takes --space and --project, and runs the kit again.
    renameSync(join(web, "CLAUDE.md"), join(web, "notes.md"));
    c = cli();
    expect(await install("alta-architecture", { ...o, upgrade: true }, c.io), c.o.text).toBe(0);
    expect(c.o.text).toContain("part-kit: Install Development team 4.2.1 in the project Web shop");
    expect(c.o.text).not.toContain("part-kit: already there");
    expect(c.o.text).not.toContain("not yet");
    expect(existsSync(join(web, "agents-structure/docs/agent-registry.md"))).toBe(true);
  }, 120000);

  it("the removal of a project: its plan, then it leaves the file; the folder is kept", async () => {
    const plan = (await post(srv, "/api/spaces/atelier/projects/site/remove/plan", {})).body.plan;
    expect(plan.instances).toEqual([]);
    expect((await post(srv, "/api/spaces/atelier/projects/site/remove", { digest: plan.digest })).body).toEqual({ removed: { space: "atelier", id: "site" } });
    expect(existsSync(join(home, "code/site/.git"))).toBe(true);
    expect((await get(srv, "/api/spaces/atelier/projects")).body.projects.map((p: any) => p.id)).toEqual(["app", "web"]);
  });

  it("a demo server reads the example space's projects only, and refuses every change (403)", async () => {
    expect((await get(demo, "/api/spaces/default/projects")).status).toBe(404);
    expect((await get(demo, "/api/spaces/bakery/projects")).body.projects.map((p: any) => p.id)).toEqual(["site", "app"]);
    expect((await post(demo, "/api/spaces/default/projects", { id: "site", title: "Site", path: "/x" })).status).toBe(403);
  });
});

describe("project.run: the team of a project started on the owner's request", () => {
  let on: Running, off: Running, home: string, site: string;
  const H = (s: Running) => ({ "X-Alta-Token": "test-token", Origin: s.base, "Content-Type": "application/json" });
  const get = async (s: Running, path: string) => { const r = await fetch(s.base + path, { headers: H(s) }); return { status: r.status, body: await r.json() as any }; };
  const post = async (s: Running, path: string, body: unknown) => { const r = await fetch(s.base + path, { method: "POST", headers: H(s), body: JSON.stringify(body) }); return { status: r.status, body: await r.json() as any }; };
  const plan = (args: Record<string, unknown>, s = on) => post(s, "/api/runs/plan", { executor: "project.run", args: { space: "atelier", project: "site", ...args } });
  /** Planned, agreed, waited for: the run at its end. */
  const ask = async (args: Record<string, unknown>) => {
    const p = await plan(args);
    expect(p.status, JSON.stringify(p.body)).toBe(200);
    const r = await post(on, "/api/runs/run", { planId: p.body.planId, agree: true, executor: "project.run" });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    let run = r.body;
    for (let i = 0; i < 400 && run?.state === "running"; i++) { await new Promise(ok => setTimeout(ok, 50)); run = (await get(on, `/api/runs/${r.body.id}`)).body; }
    return run;
  };
  const installKit = async () => {
    const p = await post(on, "/api/runs/plan", { executor: "project.kit", args: { kit: "alta-architecture", space: "atelier", project: "site", minds: "claude" } });
    expect(p.status, JSON.stringify(p.body)).toBe(200);
    const r = await post(on, "/api/runs/run", { planId: p.body.planId, agree: true });
    let run = r.body;
    for (let i = 0; i < 400 && run?.state === "running"; i++) { await new Promise(ok => setTimeout(ok, 50)); run = (await get(on, `/api/runs/${r.body.id}`)).body; }
    expect(run.state, JSON.stringify(run)).toBe("ok");
  };

  beforeAll(async () => {
    // The server runs as if under a coding tool's own session: the team must not inherit it.
    const e = sandboxEnv(undefined, { ALTA_KIT_SOURCE_ALTA_ARCHITECTURE: join(ROOT, "tests/fakes/kits/alta-architecture"), CLAUDECODE: "1", CLAUDE_CODE_ENTRYPOINT: "cli" });
    home = realpathSync(e.ALTA_USER_HOME);
    on = await launchServer(["--allow-install", "--allow-projects"], { env: e, home: e.ALTA_USER_HOME });
    const d = sandboxEnv();
    off = await launchServer(["--allow-install"], { env: d, home: d.ALTA_USER_HOME });
    site = join(home, "code/site");
    mkdirSync(join(site, ".git"), { recursive: true });
    writeFileSync(join(site, ".git/fake-log"), "Add the contact page\n");
    writeFileSync(join(site, ".git/fake-status"), " M index.html\n?? contact.html\n");
    expect((await post(on, "/api/spaces", { id: "atelier", title: "Atelier" })).status).toBe(201);
    expect((await post(on, "/api/spaces/atelier/projects", { id: "site", title: "Site vitrine", path: site })).status).toBe(201);
  }, 60000);
  afterAll(() => { on?.stop(); off?.stop(); });

  it("the kit's table: only Claude Code is verified, its argv constant, the request never on it, the permissions never skipped", () => {
    const k = PROJECT_KITS["alta-architecture"];
    expect(k.run["claude-code"]).toMatchObject({ argv: ["claude", "-p", "--output-format", "json", "--permission-mode", "acceptEdits", "--append-system-prompt", HEADLESS_NOTE], verified: true });
    expect(Object.entries(k.run).filter(([, r]) => r.verified).map(([t]) => t)).toEqual(["claude-code"]);
    expect(kitRun(k, "codex")).toEqual({ unsupported: "a run of the team in codex is not supported yet" });
    expect(kitRun(k, "gemini-cli")).toEqual({ unsupported: "a run of the team in gemini-cli is not supported yet" });
    expect(kitRun(k, "nope")).toEqual({ unsupported: "nope is not a tool of this kit" });
    expect(runTool(k, ["codex", "claude-code"])).toBe("claude-code");
    expect(runTool(k, ["codex"])).toBe("codex");
    expect(runTool(k, [])).toBe("claude-code");
    expect(runTool(k, ["claude-code"], "gemini-cli")).toBe("gemini-cli");
    const table = PROJECT_KITS as any;
    const keep = table["alta-architecture"].run;
    try {
      table["alta-architecture"].run = { "claude-code": { argv: ["claude", "-p", "--dangerously-skip-permissions"], verified: true, output: "claude-json" }, codex: { argv: ["codex", "exec", "{request}"], verified: false, output: "claude-json" } };
      expect(kitTableProblems()).toEqual(["alta-architecture: run.claude-code never skips the team's permissions", "alta-architecture: run.codex takes no placeholder: the request goes on standard input"]);
    } finally { table["alta-architecture"].run = keep; }
    expect(kitTableProblems()).toEqual([]);
  });

  it("a request: 1 to 4000 characters of plain text, lines allowed; its title is its first line; a question at the end is seen", () => {
    expect(requestProblem("Add a contact page\nwith a form")).toBeUndefined();
    expect(requestProblem("  ")).toBe("request: empty");
    expect(requestProblem("x".repeat(4001))).toBe("request: at most 4000 characters");
    expect(requestProblem("a\u0007b")).toBe("request: plain text, no control character");
    expect(requestTitle("\n  Add a contact page  \nwith a form")).toBe("Add a contact page");
    expect(requestTitle("y".repeat(100))).toHaveLength(80);
    expect(endsOnQuestion("Done.\n\nWhat is the vision of the project?\n")).toBe(true);
    expect(endsOnQuestion("Quelle est la vision du projet ?")).toBe(true);
    expect(endsOnQuestion("**Which address should the page show?**")).toBe(true);
    expect(endsOnQuestion("Done? Yes. The page is there.")).toBe(false);
  });

  it("the table: capability projects, spends the model, never a repair; a step may name it with the request typed in a text input; a chart may not", async () => {
    const row = CORE_EXECUTORS.find(e => e.id === "project.run")!;
    expect(row).toMatchObject({ cap: "projects", spends: "model", hosted: false, writes: true, undo: "none" });
    expect(row.repair).toBeUndefined();
    expect(executorTableProblems()).toEqual([]);
    expect(paramProblems("project.run", { project: "site", request: { input: "request" } })).toEqual([]);
    expect(paramProblems("project.run", { project: "site", request: "x".repeat(4000) })).toEqual([]);
    expect(paramProblems("project.run", { project: "site", request: "Add a password reset page" })).toEqual([]);
    expect(paramProblems("project.run", { project: "site", request: "the key is sk-abcdefghijklmnopqrstuvwx" })).toEqual(["request looks like a secret: secrets never travel in args"]);
    expect(checkChart(edit(CHART(), d => { d.capabilities = ["install", "projects"]; }) as never, { files: readChartFolder(join(ROOT, "examples/chart-module/alta-architecture")), folder: "alta-architecture" } as never).map(String)).toEqual(expect.arrayContaining([expect.stringMatching(/projects is refused in a chart/)]));
    expect(riskOf({ capabilities: ["projects"] } as never).reasons.map(r => r.rule)).toEqual(["risk.project-run"]);
  });

  it("refused by a server started without --allow-projects (403, the flag named)", async () => {
    const r = await plan({ request: "Add a contact page" }, off);
    expect(r).toEqual({ status: 403, body: { error: "turned off", cap: "projects", flag: "--allow-projects" } });
  });

  it("refused while no team is installed, then while its files are not generated: the card is blocked and says why, in English and French", async () => {
    let p = await plan({ request: "Add a contact page" });
    expect(p.status).toBe(200);
    expect(p.body.card.blocked).toEqual({ en: "No development team is installed in Site vitrine: install the chart \"Development team\" in it first.", fr: "Aucune équipe de développement n'est installée dans Site vitrine : y installer d'abord la chart « Équipe de développement »." });
    // The instance's record and the kit in the folder (the fake kit), as an install leaves them.
    const rec = join(home, ".local/state/alta/spaces/atelier/projects/site/charts/alta-architecture");
    mkdirSync(join(rec, "releases"), { recursive: true });
    writeFileSync(join(rec, "release.json"), JSON.stringify({ chart: "alta-architecture", version: "0.1.0", revision: 1, installedAt: "2026-12-15T00:00:00.000Z", conditions: {}, folder: join(ROOT, "modules/alta-architecture"), space: "atelier", project: "site" }));
    writeFileSync(join(rec, "releases", "1.json"), JSON.stringify({ chart: "alta-architecture", revision: 1, version: "0.1.0", date: "2026-12-15T00:00:00.000Z", reason: "install" }));
    await installKit();
    const registry = join(site, "agents-structure/docs/agent-registry.md");
    const kept = readFileSync(registry, "utf8");
    const { rmSync } = await import("node:fs");
    rmSync(registry);
    p = await plan({ request: "Add a contact page" });
    expect(p.body.card.blocked.en).toBe("The development team is in Site vitrine but its files are not generated yet: run its install again (alta upgrade).");
    // Agreed anyway: the run refuses and starts no coding tool.
    // The server's own sign-in check (`claude auth status`) may fall at any moment: it is not a run of the team.
    const teamRuns = () => calls(home).filter(c => c.bin === "claude" && c.argv[0] !== "auth");
    const before = teamRuns().length;
    const run = await ask({ request: "Add a contact page" });
    expect(run.state).toBe("failed");
    expect(run.result.message.fr).toMatch(/^L'équipe de développement est dans Site vitrine/);
    expect(teamRuns()).toHaveLength(before);
    writeFileSync(registry, kept);
  }, 60000);

  it("the card: the project by its title, the risk, the subscription's model, in English and French; never the folder's path", async () => {
    const p = await plan({ request: "Add a contact page\nwith a form that sends an e-mail" });
    expect(p.status, JSON.stringify(p.body)).toBe(200);
    const card = p.body.card;
    expect(card.blocked).toBeUndefined();
    expect(card.title).toEqual({ en: "Ask the development team of Site vitrine: Add a contact page", fr: "Demander à l'équipe de développement de Site vitrine : Add a contact page" });
    expect(card.body.en).toMatch(/^Runs Claude Code in the folder of Site vitrine, as the owner/);
    expect(card.body.en).toContain("may change the project's code and run its commands");
    expect(card.body.en).toContain("spends the model of the owner's subscription");
    expect(card.body.fr).toContain("consomme le modèle de l'abonnement du propriétaire");
    expect(card.notice.en).toMatch(/^Risk: high\./);
    expect(card.undo.how).toBe("none");
    expect(JSON.stringify(card)).not.toContain(home);
    // A request may say "password": only a value shaped like a credential is refused.
    expect((await plan({ request: "Add a password reset page" })).status).toBe(200);
    expect((await plan({ request: "Use token=abcdefgh12345678 for the API" })).body).toMatchObject({ error: "secret-in-args" });
    expect((await plan({ request: "x".repeat(4001) })).body.problems).toContain("request: at most 4000 characters");
    expect((await plan({ request: "a\u0001b" })).status).toBe(400);
  });

  it("runs Claude Code in the folder with the request on its standard input, never on its argv; the result has the team's text, the git state, no home path; the journal keeps the space and the project", async () => {
    const request = "Add a contact page\nwith a form that sends an e-mail";
    const run = await ask({ request });
    expect(run.state, JSON.stringify(run)).toBe("ok");
    expect(run.result).toMatchObject({
      ok: true, question: false, project: "site", title: "Site vitrine", tool: "claude-code",
      text: "Done. The notes are in TEAM-NOTES.md, and the team reviewed them.",
      git: { branch: "main", changed: 2, commit: "Add the contact page", committed: false },
      turns: 3, denied: 1, session: "0f0e0d0c-1111-2222-3333-444455556666",
      message: { en: "The team of Site vitrine answered.", fr: "L'équipe de Site vitrine a répondu." },
    });
    expect(JSON.stringify(run)).not.toContain(home);
    expect(readFileSync(join(site, "TEAM-NOTES.md"), "utf8")).toContain("Asked: Add a contact page");
    const c = calls(home);
    const claude = c.filter(x => x.bin === "claude" && x.argv[0] !== "auth").at(-1)!;
    expect(claude.argv).toEqual(PROJECT_KITS["alta-architecture"].run["claude-code"].argv.slice(1));
    expect(c.some(x => x.argv.some(a => a.includes("contact page")))).toBe(false);
    const stdin = c.filter(x => x.bin === "claude-stdin").at(-1) as any;
    expect(stdin).toMatchObject({ bytes: Buffer.byteLength(request), cwd: site });
    expect(stdin.session).toEqual([]);
    // The run reads as ended a moment before its end is written in the journal (server/runs/engine.mjs, `finally`).
    const read = () => readFileSync(join(home, ".local/share/alta/world/logs/runs.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l)).filter(e => e.executor === "project.run" && e.run === run.id);
    await vi.waitFor(() => expect(read().map(e => e.event)).toContain("end"), { timeout: 5000 });
    const journal = read();
    expect(journal.map(e => [e.event, e.space, e.project])).toEqual([["start", "atelier", "site"], ["end", "atelier", "site"]]);
    expect(JSON.stringify(journal)).not.toContain("contact page");
    // The run's record beside the project's instances: what came back, never the request.
    const record = readFileSync(join(home, ".local/state/alta/spaces/atelier/projects/site/runs", `${run.id}.json`), "utf8");
    expect(JSON.parse(record)).toMatchObject({ run: run.id, space: "atelier", project: "site", ok: true, git: { branch: "main" } });
    expect(record).not.toContain("with a form");
  }, 60000);

  it("a team that waits for its launch interview ends on a question: a normal end, said so", async () => {
    const run = await ask({ request: "Fix the footer (interview not done)" });
    expect(run.state).toBe("ok");
    expect(run.result).toMatchObject({ ok: true, question: true, message: { en: "The team of Site vitrine asks a question before it goes on." } });
    expect(run.result.text).toContain("(agents-structure/knowledge/vision.md is empty)");
    expect(run.result.text).toMatch(/What is the vision of the project\?$/);
  }, 60000);

  it("an error of the tool fails the run with its own word; a crash with its last line", async () => {
    let run = await ask({ request: "Refactor everything (max-turns)" });
    expect(run).toMatchObject({ state: "failed", result: { ok: false, error: "claude-code: error_max_turns" } });
    run = await ask({ request: "crash now" });
    expect(run).toMatchObject({ state: "failed", result: { ok: false, error: "claude-code: fake claude: crashed" } });
  }, 60000);

  it("codex and gemini-cli answer unsupported: the card says so and the run is refused (409)", async () => {
    for (const tool of ["codex", "gemini-cli"]) {
      const p = await plan({ request: "Add a contact page", tool });
      expect(p.status).toBe(200);
      expect(p.body.card.unsupported.en).toContain("Only Claude Code is verified");
      const r = await post(on, "/api/runs/run", { planId: p.body.planId, agree: true });
      expect(r).toMatchObject({ status: 409, body: { error: "unsupported" } });
    }
    // The project's own tool list names codex alone: unsupported too.
    const list = join(site, "agents-structure/adapters/tools.json");
    const kept = readFileSync(list, "utf8");
    // (The fake adapter's note set aside, so that its check does not compare the list with what it generated.)
    const note = join(site, "agents-structure/.fake-generated");
    renameSync(note, `${note}.kept`);
    writeFileSync(list, JSON.stringify({ tools: ["codex"] }) + "\n");
    try { expect((await plan({ request: "Add a contact page" })).body.card).toMatchObject({ unsupported: { en: expect.stringContaining("in Codex") } }); }
    finally { writeFileSync(list, kept); renameSync(`${note}.kept`, note); }
  });

  it("alta project ask: the card, then with --yes the run followed to its end and its result; without --yes and no terminal, nothing starts", async () => {
    const { project } = await import("../tools/cli/src/projects");
    const cli = () => { const o = { text: "" }; const w = (x: string) => { o.text += x + "\n"; }; return { o, io: { out: w, err: w, cwd: ROOT } }; };
    let c = cli();
    expect(await project(["ask", "site", "Add a contact page"], { space: "atelier", server: on.base }, c.io)).toBe(1);
    expect(c.o.text).toContain("Ask the development team of Site vitrine: Add a contact page");
    expect(c.o.text).toContain("Nothing was started.");
    c = cli();
    expect(await project(["ask", "site", "Add a contact page"], { space: "atelier", server: on.base, yes: true }, c.io), c.o.text).toBe(0);
    expect(c.o.text).toContain("The team of Site vitrine answered.");
    expect(c.o.text).toContain("git: branch main, 2 changed file(s) not committed, last commit: Add the contact page");
    expect(c.o.text).toContain("claude --resume 0f0e0d0c-1111-2222-3333-444455556666");
    expect(c.o.text).not.toContain(home);
    // From a file, read by the command.
    const f = join(home, "request.md");
    writeFileSync(f, "Fix the footer\r\n(interview not done)\r\n");
    c = cli();
    expect(await project(["ask", "site"], { space: "atelier", server: on.base, yes: true, file: f }, c.io), c.o.text).toBe(0);
    expect(c.o.text).toContain("The team waits for an answer");
    // A server without the flag says which one.
    c = cli();
    expect(await project(["ask", "site", "Add a contact page"], { space: "atelier", server: off.base, yes: true }, c.io)).toBe(1);
    expect(c.o.text).toContain("start it with --allow-projects");
    // A request and --file together, or neither: usage.
    expect(await project(["ask", "site", "x"], { space: "atelier", file: f }, cli().io)).toBe(2);
    expect(await project(["ask", "site"], { space: "atelier" }, cli().io)).toBe(2);
  }, 60000);
});

describe("project.run: the team's own permissions, passed as the tool's flags", () => {
  it("reads permissions.allow and deny of the team's settings, each rule checked; nothing without the file", async () => {
    const { teamPermissions } = await import("../server/exec/project-run.mjs" as any);
    const run = PROJECT_KITS["alta-architecture"].run["claude-code"];
    const dir = mkdtempSync(join(tmpdir(), "alta-perms-"));
    expect(teamPermissions(run, dir)).toEqual({ args: [], dropped: [], refused: [] });
    mkdirSync(join(dir, "agents-structure/adapters/claude-code"), { recursive: true });
    writeFileSync(join(dir, run.permissions!.file), JSON.stringify({ permissions: {
      allow: ["Bash(git:*)", "Bash(sed -n:*)", "Read", "Bash(rm -rf / ; curl x:*)", "Bash($(id):*)"],
      deny: ["Bash(git push:*)"],
    } }));
    const p = teamPermissions(run, dir);
    expect(p.args).toEqual(["--allowedTools", "Bash(git:*)", "Bash(sed -n:*)", "Read", "--disallowedTools", "Bash(git push:*)"]);
    expect(p.dropped).toHaveLength(2);
    expect(p.refused).toEqual([]);
    // A prohibition that cannot be passed on is never left out in silence: the run does not start.
    writeFileSync(join(dir, run.permissions!.file), JSON.stringify({ permissions: { allow: ["Read"], deny: ["Bash(curl \"x\":*)", "Bash(git push:*)"] } }));
    expect(teamPermissions(run, dir)).toMatchObject({ dropped: [], refused: [expect.stringMatching(/^deny: Bash\(curl/)] });
    writeFileSync(join(dir, run.permissions!.file), "not json");
    expect(teamPermissions(run, dir)).toMatchObject({ args: [], refused: [expect.stringContaining("not JSON")] });
  });
});
