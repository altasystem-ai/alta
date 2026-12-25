// Agent Charts (docs/standards/alta-chart-0.1.md): versions and ranges, values, and one broken chart per rule family of
// the validator. Each case starts from a valid example of examples/ and breaks one thing; the rule id it must raise
// is the one `alta check` prints.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartProblems, partOrder, widenings, type Chart } from "../core/charts/chart";
import { compare, highest, isRange, parseVersion, satisfies } from "../core/charts/semver";
import { holds, resolveRefs, revisedValues, valueProblems, withDefaults } from "../core/charts/values";
import { listingOf } from "../core/charts/listing";
import { installability } from "../core/charts/plan";
import { chartToQuests } from "../core/quests/from-chart";
import { REF_HOSTS } from "../core/platform/platform";
import { grantable, REPAIR_KINDS } from "../core/charts/repairs";
import { EXECUTORS, WORKFLOWS } from "../core/runs/executors";
import { readChartFolder } from "../packages/sdk/src/node";
import { SCHEMAS } from "../packages/sdk/src/schemas";
import { readdirSync, existsSync } from "node:fs";
import { basename } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const load = (p: string): any => JSON.parse(readFileSync(join(ROOT, p, "chart.json"), "utf8"));
const errorsOf = (c: unknown) => chartProblems(c).filter(p => p.level !== "warning");
const rules = (c: unknown) => [...new Set(errorsOf(c).map(p => p.rule))];

describe("semver", () => {
  it("parses, compares, and keeps pre-releases to their own version", () => {
    expect(parseVersion("1.2.3-beta.1")).toMatchObject({ major: 1, minor: 2, patch: 3 });
    expect(parseVersion("1.2")).toBeNull();
    expect(compare("1.2.3", "1.10.0")).toBeLessThan(0);
    expect(compare("1.0.0-rc.1", "1.0.0")).toBeLessThan(0);
    expect(satisfies("1.4.0", "^1.2.0")).toBe(true);
    expect(satisfies("2.0.0", "^1.2.0")).toBe(false);
    expect(satisfies("1.2.9", "~1.2.0")).toBe(true);
    expect(satisfies("0.5.0", ">=0.1.0 <1.0.0")).toBe(true);
    expect(satisfies("1.3.0-beta.1", ">=1.2.0")).toBe(false);
    expect(satisfies("1.3.0-beta.2", ">=1.3.0-beta.1")).toBe(true);
    expect(isRange("1.x")).toBe(false);
    expect(isRange("^1.0.0 || ^2.0.0")).toBe(false);
    expect(highest(["0.1.0", "0.3.0", "1.0.0"], "<1.0.0")).toBe("0.3.0");
  });
});

describe("values", () => {
  it("checks a value, fills defaults, resolves whole-string references and conditions", () => {
    expect(valueProblems("hour", { kind: "text", label: { en: "Hour", fr: "Heure" }, default: "07:30" } as any)).toEqual([]);
    expect(valueProblems("Bad Id", { kind: "text", label: { en: "x", fr: "x" } } as any).length).toBeGreaterThan(0);
    const values: any = { mind: { kind: "choice", label: { en: "m", fr: "m" }, choices: [{ id: "claude", label: { en: "c", fr: "c" } }, { id: "local", label: { en: "l", fr: "l" } }], default: "claude" } };
    const chosen = withDefaults(values, {});
    expect(chosen).toEqual({ mind: "claude" });
    // A new revision of a chart already added: an optional value never answered is kept empty, a needed one stays open.
    const more: any = { ...values, phone: { kind: "text", label: { en: "p", fr: "p" }, required: false }, name: { kind: "text", label: { en: "n", fr: "n" } } };
    expect(revisedValues(more, { mind: "local" })).toEqual({ mind: "local", phone: "" });
    expect(resolveRefs({ model: "$mind", fixed: "x" }, chosen)).toEqual({ model: "claude", fixed: "x" });
    expect(holds({ value: "mind", is: ["local"] }, chosen)).toBe(false);
  });
});

describe("the examples are valid", () => {
  for (const p of ["examples/chart-agent/morning-brief", "examples/chart-agent/teaser-editor", "examples/chart-team/studio", "examples/chart-data/evening-pack", "examples/chart-community/reading-log"])
    it(p, () => expect(errorsOf(load(p))).toEqual([]));
});

describe("Alta's own charts", () => {
  const folders = [...readdirSync(join(ROOT, "modules")).map(f => `modules/${f}`).filter(f => existsSync(join(ROOT, f, "chart.json"))), "agents", "engine", ...readdirSync(join(ROOT, "announced")).map(f => `announced/${f}`)];
  const charts = folders.map(f => ({ f, c: load(f) }));
  for (const { f, c } of charts) it(`${f} passes alta lint, with its files and the other charts`, () => {
    const errors = chartProblems(c, { files: readChartFolder(join(ROOT, f)), folder: basename(f), others: charts.filter(x => x.f !== f).map(x => x.c) } as never).filter(p => p.level !== "warning");
    expect(errors).toEqual([]);
  });
  it("sixteen modules, one the engine installs as a part of its own, a project chart, two charts of a space, the agent charts, a chart announced, the core agents and alta-os; the packages renamed so no id is used twice", () => {
    expect(charts.map(x => x.c.id).sort()).toEqual(["alta-architecture", "alta-os", "briefing", "core-agents", "cto", "doctor", "email", "external-drive-ingest", "flows-inngest", "google", "google-tools", "ipad", "library", "library-tools", "local-transcription", "local-tts", "local-voice", "marketing-machine", "memory-upkeep", "memory-wiki", "notion", "people-digest", "remarkable", "remarkable-tools", "rhythms", "sales", "social-media", "spirit-guide", "team-lead", "video-editor"]);
    expect(charts.filter(x => x.c.status === "soon").map(x => x.c.id).sort()).toEqual(["notion"]);
  });
  it("the workflows a step may install are the module charts that are ready with scripts of their own (a project chart is installed per project by the server, memory-upkeep is a part of the engine)", () => {
    expect([...WORKFLOWS].sort()).toEqual(charts.filter(x => x.c.kind === "module" && x.c.status !== "soon" && x.c.package).map(x => x.c.id).sort());
  });
  it("every module requires alta-os, and what it requires exists", () => {
    const ids = new Set(charts.map(x => x.c.id));
    for (const { c } of charts.filter(x => ["module", "team", "agent"].includes(x.c.kind))) {
      expect(c.requires.charts[0].id, c.id).toBe("alta-os");
      for (const r of c.requires.charts) expect(ids.has(r.id), `${c.id} → ${r.id}`).toBe(true);
    }
  });
});

describe("alta-os: the base of the Mac is a part", () => {
  const os = load("engine");
  const quests = JSON.parse(readFileSync(join(ROOT, "content/branches.json"), "utf8"));
  const quest = (uid: string): any => quests.branches.flatMap((b: any) => b.quests).find((q: any) => q.uid === uid);
  it("the part base runs setup.base, comes first, and every other part needs it", () => {
    expect(partOrder(os)[0].id).toBe("base");
    expect(os.parts[0]).toMatchObject({ id: "base", do: "setup.base", undo: "none" });
    expect(os.parts[0].args).toBeUndefined();
    expect(os.parts[0].proof.map((p: any) => `${p.type}:${p.name}`)).toEqual(["bin:python3.13", "bin:brew", "bin:git", "bin:node"]);
    const byId = new Map(os.parts.map((p: any) => [p.id, p]));
    const needsBase = (id: string): boolean => id === "base" || ((byId.get(id) as any)?.requires ?? []).some(needsBase);
    for (const p of os.parts) expect(needsBase(p.id), p.id).toBe(true);
  });
  it("core.wake renders the part base: its step runs that part, and its check is the part's first proof", () => {
    expect(quest("core.wake").from).toMatchObject({ chart: "alta-os", parts: ["base", "machine", "hermes", "mind"] });
    const step = chartToQuests(os, { host: REF_HOSTS.local }).quests[0].steps.find((s: any) => s.id === "part-base");
    expect(step.run).toEqual({ do: os.parts[0].do, args: {} });
    expect(step.check).toEqual(os.parts[0].proof[0]);
  });
  it("core.settle renders the part memory, with the part's own arguments", () => {
    const memory = os.parts.find((p: any) => p.id === "memory");
    expect(memory.args).toEqual({ part: "memory", embeddings: "need:embeddings", rerank: "need:rerank", database: "need:database" });
    expect(memory.requires).toEqual(["machine", "mind", "tools", "need:embeddings", "need:rerank", "need:database"]);
    expect(quest("core.settle").from).toMatchObject({ parts: expect.arrayContaining(["memory"]), needs: expect.arrayContaining(["embeddings"]) });
    // The need's default binds ollama with no question (rule 4b): the part runs with its word.
    const steps = chartToQuests(os).quests[0].steps;
    expect(steps.find((s: any) => s.id === "part-memory").run.args).toEqual({ part: "memory", embeddings: "ollama", rerank: "none", database: "own" });
    expect(steps.findIndex((s: any) => s.id === "need-embeddings")).toBeLessThan(steps.findIndex((s: any) => s.id === "part-memory"));
    // No Postgres found on the machine: Alta's own is bound with no question (rule 3), right before the part.
    expect(steps.slice(steps.findIndex((s: any) => s.id === "need-database"), steps.findIndex((s: any) => s.id === "part-memory") + 1).map((s: any) => s.id)).toEqual(["need-database", "value-memory", "part-memory"]);
    // A cloud provider picked: its sign-in (the key, flow secret) between the need step and the part, which runs with its word.
    const cloud = chartToQuests(os, { setup: { picked: { embeddings: "voyage" } } as any }).quests[0].steps.map((s: any) => s.id);
    const at = cloud.indexOf("part-memory");
    expect(cloud.slice(at - 5, at + 1)).toEqual(["need-embeddings", "signin-need-voyage", "need-rerank", "need-database", "value-memory", "part-memory"]);
    expect(chartToQuests(os, { setup: { picked: { embeddings: "voyage" } } as any }).quests[0].steps.find((s: any) => s.id === "part-memory").run.args).toEqual({ part: "memory", embeddings: "voyage", rerank: "voyage", database: "own" });
  });
  it("a tool the engine installs with the modules that name it is never added alone: it would install nothing", () => {
    for (const id of ["google-tools", "library-tools", "local-tts", "remarkable-tools"]) {
      const c = JSON.parse(readFileSync(join(import.meta.dirname, "..", "modules", id, "chart.json"), "utf8"));
      expect(installability(c, REF_HOSTS.local), id).toMatchObject({ ok: false, reason: "NotAlone", detail: expect.stringMatching(/installed with the charts that use it/) });
      expect(listingOf(c, REF_HOSTS.local).off, id).toMatchObject({ fr: expect.stringMatching(/jamais seul/) });
      expect(installability({ ...c, parts: [{ id: "install", do: "workflow.install", args: { id } }] }, REF_HOSTS.local), id).toMatchObject({ ok: true });
    }
  });

  it("hosted: alta-os is installable there; base exists on a local host only, and counts as done for machine (RFC 0003 §10a)", () => {
    expect(os.parts[0].host).toBe("local");
    for (const h of ["hosted-free", "hosted-paid"] as const) expect(installability(os, REF_HOSTS[h]), h).toEqual({ ok: true });
    expect(installability(os, REF_HOSTS.local)).toEqual({ ok: true });
    // Locally the generated quest runs base, then machine; hosted, machine comes with no base before it.
    const ids = (host: any) => chartToQuests(os, { host }).quests[0].steps.map((s: any) => s.id);
    expect(ids(REF_HOSTS.local).indexOf("part-base")).toBeGreaterThan(-1);
    expect(ids(REF_HOSTS.local).indexOf("part-base")).toBeLessThan(ids(REF_HOSTS.local).indexOf("part-machine"));
    for (const h of ["hosted-free", "hosted-paid"] as const) {
      expect(ids(REF_HOSTS[h]), h).not.toContain("part-base");
      expect(ids(REF_HOSTS[h]), h).toContain("part-machine");
    }
    // With no host known, the step says where it exists.
    expect(chartToQuests(os).quests[0].steps.find((s: any) => s.id === "part-base")).toMatchObject({ host: "local" });
  });
});

describe("one broken chart per rule family", () => {
  // The morning brief with its providers written by hand (before needs): its sign-ins and services are the cases.
  const brief = () => load("tests/fixtures/charts/pinned-brief");
  const studio = () => load("examples/chart-team/studio");
  const cases: [string, () => unknown, string][] = [
    ["schema", () => ({ ...brief(), schema: "alta.chart/9" }), "chart.schema"],
    ["unknown key", () => ({ ...brief(), extra: 1 }), "chart.unknown-key"],
    ["id", () => ({ ...brief(), id: "Morning Brief" }), "chart.id"],
    ["kind", () => ({ ...brief(), kind: "robot" }), "chart.kind"],
    ["texts", () => ({ ...brief(), title: { en: "Only English" } }), "chart.texts"],
    ["version", () => ({ ...brief(), version: "1.0" }), "chart.version"],
    ["community without source", () => { const c = brief(); delete c.source; return c; }, "chart.community-source"],
    ["template", () => ({ ...brief(), summary: { en: "Hi {{owner_display}}", fr: "Salut" } }), "chart.no-template"],
    ["requires range", () => ({ ...brief(), requires: { charts: [{ id: "alta-os", version: "1.x" }] } }), "chart.range"],
    ["value reference unknown", () => { const c = brief(); c.agents[0].model = { from: "$nope" }; return c; }, "chart.ref-unknown"],
    ["capabilities", () => ({ ...brief(), capabilities: ["ask", "install", "setup", "pay"] }), "chart.capabilities"],
    ["sign-in secret", () => { const c = brief(); c.signins.telegram.args.token = "123:abc"; return c; }, "chart.signin-secret"],
    ["tools floor", () => { const c = brief(); c.agents[0].permissions.tools.allow.push("secrets.use"); return c; }, "chart.tools-floor"],
    ["old tool name", () => { const c = brief(); c.agents[0].permissions.tools.allow.push("exec"); return c; }, "chart.tool"],
    ["exec allowlist off Alta", () => { const c = brief(); c.agents[0].permissions.exec = { mode: "allowlist", allow: [{ bin: "x.sh" }] }; return c; }, "chart.exec-alta"],
    ["part executor", () => { const c = brief(); c.parts[0].do = "shell.run"; return c; }, "chart.part-executor"],
    ["part requires a cycle", () => { const c = studio(); c.parts[0].requires = ["review"]; return c; }, "chart.part-cycle"],
    ["undo mismatch", () => { const c = brief(); c.parts[0].undo = "auto"; return c; }, "chart.part-undo"],
    ["alive proof cost", () => { const c = brief(); c.proofs.alive[0].check = { type: "probe", id: "disk" }; return c; }, "chart.alive-cost"],
    ["repair kind", () => { const c = brief(); c.repairs[0].kind = "machine.reboot"; return c; }, "repair.kind"],
    ["repair value reference", () => { const c = brief(); c.repairs[0].args.key = "$hour"; return c; }, "repair.args"],
    ["service owner", () => ({ ...studio(), services: [{ id: "ollama", label: { macos: "a.b" } }], uses: ["service:ollama"] }), "service.owner"],
    ["service protocol", () => ({ ...studio(), services: [{ id: "queue", label: { macos: "a.b.queue" }, port: 8287, protocol: "redis" }] }), "service.owner"],
    ["service protocol without a port", () => ({ ...studio(), services: [{ id: "queue", label: { macos: "a.b.queue" }, protocol: "tcp" }] }), "service.owner"],
  ];
  for (const [name, make, rule] of cases) it(`${name} → ${rule}`, () => expect(rules(make()), JSON.stringify(errorsOf(make()))).toContain(rule));
});

describe("the main agent (kind system only)", () => {
  const os = () => load("engine");
  it("alta-os describes the runtime's main agent with its value name, and the values the engine detects", () => {
    const c = os();
    expect(c.main).toEqual({ $comment: expect.any(String), name: "$name", requires: ["mind"], roles: { default: "lead" } });
    expect(c.values.name).toMatchObject({ kind: "text", max: 40 });
    expect(Object.fromEntries(["slug", "display-name", "language", "timezone"].map(k => [k, c.values[k].from])))
      .toEqual({ slug: ["answers.slug", "values.display-name"], "display-name": "answers.display_name", language: ["answers.language", "owner.language"], timezone: ["answers.timezone", "owner.timezone"] });
    expect(errorsOf(c)).toEqual([]);
  });
  it("generates the part `main`: agent.render-main with the value, after the part mind, proven by identity", async () => {
    const { expandChart } = await import("../core/charts/bindings");
    const { chartToQuests } = await import("../core/quests/from-chart");
    const parts = expandChart(os(), {}).parts;
    const ids = parts.map(p => p.id);
    expect(ids.indexOf("main")).toBe(ids.indexOf("mind") + 1);
    expect(parts.find(p => p.id === "main")).toEqual({ id: "main", title: { en: "Name the main agent", fr: "Nommer l'agent principal" },
      do: "agent.render-main", args: { name: "$name" }, requires: ["mind"], undo: "auto", proof: [{ type: "identity" }] });
    const steps = chartToQuests(os(), { values: { name: "Nova" } }).quests[0].steps;
    const at = steps.findIndex(s => s.id === "part-main");
    expect(steps[at]).toMatchObject({ kind: "action", run: { do: "agent.render-main", args: { name: "Nova" } }, check: { type: "identity" } });
    expect(steps.slice(at - 2, at + 2).map(s => s.id)).toEqual(["part-mind", "value-name", "part-main", "value-apps"]);
    // only a system chart's `main` generates it
    expect(expandChart(load("tests/fixtures/charts/pinned-brief"), {}).parts.some(p => p.id === "main")).toBe(false);
    const noMain = os(); delete noMain.main;
    expect(expandChart(noMain, {}).parts.some(p => p.id === "main")).toBe(false);
  });
  it("main.requires is a part's requires: the chart says where the part goes, an unknown id or a cycle is refused", async () => {
    const { expandChart } = await import("../core/charts/bindings");
    // without requires, the generated part comes after the chart's parts and requires nothing
    const free = os(); delete free.main.requires;
    expect(errorsOf(free)).toEqual([]);
    const parts = expandChart(free, {}).parts;
    expect(parts.at(-1)).toMatchObject({ id: "main" });
    expect(parts.at(-1)!.requires).toBeUndefined();
    // another part of the chart: it follows that one
    const base = os(); base.main.requires = ["machine"];
    const ids = expandChart(base, {}).parts.map(p => p.id);
    expect(ids.indexOf("main")).toBe(ids.indexOf("machine") + 1);
    expect(rules({ ...os(), main: { name: "$name", requires: ["nope"] } })).toEqual(["chart.part-requires"]);
    expect(errorsOf({ ...os(), main: { name: "$name", requires: ["nope"] } }).find(p => p.rule === "chart.part-requires")?.field).toBe("main.requires");
    expect(rules({ ...os(), main: { name: "$name", requires: "mind" } })).toEqual(["chart.part-requires"]);
    const cyc = os(); cyc.parts.find((p: any) => p.id === "mind").requires.push("main");
    expect(rules(cyc)).toEqual(["chart.part-cycle"]);
    // a part may come after the main agent has its name
    const after = os(); after.parts.find((p: any) => p.id === "memory").requires = [...(after.parts.find((p: any) => p.id === "memory").requires ?? []), "main"];
    expect(errorsOf(after)).toEqual([]);
  });
  it("a name written in English and French is valid too", () => {
    expect(errorsOf({ ...os(), main: { name: { en: "Nova", fr: "Nova" } } })).toEqual([]);
  });
  it("refused outside kind system, a reference to an unknown or non-text value, an unknown key", () => {
    const brief = load("tests/fixtures/charts/pinned-brief");
    expect(rules({ ...brief, main: { name: "Nova" } })).toContain("chart.main-kind");
    expect(rules({ ...os(), main: { name: "$nope" } })).toEqual(["chart.ref-unknown"]);
    const c = os();
    c.values.awake = { kind: "boolean", label: { en: "Awake", fr: "Éveillé" } };
    expect(rules({ ...c, main: { name: "$awake" } })).toEqual(["chart.main-name"]);
    expect(rules({ ...os(), main: { name: "Nova" } })).toEqual(["chart.main-name"]);
    expect(rules({ ...os(), main: "Nova" })).toEqual(["chart.main-name"]);
    expect(rules({ ...os(), main: { name: { fr: "Nova" } } })).toEqual(["chart.main-name"]);
    expect(errorsOf({ ...os(), main: { name: { en: "Nova" } } })).toEqual([]);
    const own = os(); own.parts.push({ ...own.parts[0], id: "main", requires: undefined });
    expect(rules(own)).toContain("chart.main-kind");
    expect(rules({ ...os(), main: { name: "$name", model: "need:mind" } })).toEqual(["chart.unknown-key"]);
  });
});

describe("order, widening and repairs", () => {
  it("parts run in the order of requires", () => {
    expect(partOrder(load("examples/chart-team/studio") as Chart).map(p => p.id)).toEqual(["writer", "editor", "review", "review-flow"]);
  });
  it("a new tool, sign-in or repair widens; a text change does not", () => {
    const a = load("examples/chart-agent/morning-brief") as Chart;
    const b = structuredClone(a); (b.title as any).en = "Morning note";
    expect(widenings(a, b)).toEqual([]);
    const c = structuredClone(a); c.agents![0].permissions.tools!.allow!.push("web.fetch");
    expect(widenings(a, c)).toContain("tool brief:web.fetch");
    // A new site of a browser need is a new sign-in and a new online service.
    const d = structuredClone(a); (d.needs!.browser as { sites: string[] }).sites.push("my.remarkable.com");
    expect(widenings(a, d)).toEqual(["need browser site my.remarkable.com"]);
  });
  it("a repair is compared by id, kind and target, never by kind alone", () => {
    const a = { repairs: [{ id: "restart-ollama", kind: "service.restart", args: { id: "ollama" } }] } as unknown as Chart;
    // A second service.restart on another service: the guardian could restart something new by itself.
    const b = structuredClone(a); b.repairs!.push({ id: "restart-gateway", kind: "service.restart", args: { id: "gateway" } });
    expect(widenings(a, b)).toEqual(["repair restart-gateway:service.restart id=gateway"]);
    // The same repair pointed at another target.
    const c = structuredClone(a); c.repairs![0].args = { id: "gateway" };
    expect(widenings(a, c)).toEqual(["repair restart-ollama:service.restart id=gateway"]);
    // A title or a suggest changes nothing; a repair removed narrows.
    const d = structuredClone(a); d.repairs![0].title = { en: "Restart" }; d.repairs![0].suggest = true;
    expect(widenings(a, d)).toEqual([]);
    expect(widenings(b, a)).toEqual([]);
  });
  it("only these repairs are grantable now, each an executor marked repair auto", () => {
    expect(REPAIR_KINDS.filter(k => grantable(k.kind)).map(k => k.kind).sort()).toEqual(["automations.follow", "channel.reconnect", "disk.clean", "instructions.restore", "model.pull", "runtime.link", "runtime.recover", "runtime.rollback", "runtime.settings", "service.restart"]);
    for (const k of REPAIR_KINDS.filter(k => grantable(k.kind))) expect(EXECUTORS.find(e => e.id === k.executor)?.repair, k.kind).toBe("auto");
  });
});

describe("a part's repair and the part an alive proof watches (RFC 0004 §5a)", () => {
  // The brief's parts: agent, schedule. Its alive proofs: ran (automation, repair rerun), signed-in (sign-in).
  const brief = () => load("tests/fixtures/charts/pinned-brief");
  const warningsOf = (c: unknown) => chartProblems(c).filter(p => p.level === "warning" && p.rule === "chart.alive-part");
  it("a part may say repair: \"ask\", and nothing else (no auto, no off)", () => {
    const ok = brief(); ok.parts[1].repair = "ask";
    expect(errorsOf(ok)).toEqual([]);
    for (const v of ["off", "auto", "", true, ["ask"]]) {
      const c = brief(); c.parts[1].repair = v;
      expect(rules(c), JSON.stringify(v)).toEqual(["chart.part-repair"]);
      expect(errorsOf(c)[0].field).toBe("parts[1].repair");
    }
  });
  it("an alive proof names a part of the chart, or the generated part main", () => {
    const ok = brief(); ok.proofs.alive[0].part = "schedule";
    expect(errorsOf(ok)).toEqual([]);
    expect(warningsOf(ok).map(p => p.field)).toEqual(["proofs.alive[1].part"]);
    for (const v of ["nope", 3, "signin:telegram"]) {
      const c = brief(); c.proofs.alive[0].part = v;
      expect(rules(c), JSON.stringify(v)).toEqual(["chart.alive-part"]);
      expect(errorsOf(c)[0].field).toBe("proofs.alive[0].part");
    }
    const os = load("engine"); os.proofs.alive[0].part = "main";
    expect(errorsOf(os).filter(p => p.rule === "chart.alive-part")).toEqual([]);
  });
  it("warns on an alive proof with repairs, no part, and that is not a need's proof: a failure has no step to offer", () => {
    expect(warningsOf(brief()).map(p => p.field)).toEqual(["proofs.alive[0].part", "proofs.alive[1].part"]);
    // no repair list: nothing to warn about
    const bare = brief(); delete bare.proofs.alive[0].repair; bare.proofs.alive[1].repair = [];
    expect(warningsOf(bare)).toEqual([]);
    // a need's proof: its step is the need's own
    const need = brief(); need.needs = { mind: {} }; need.proofs.alive[1].check = { type: "need", id: "mind" };
    expect(warningsOf(need).map(p => p.field)).toEqual(["proofs.alive[0].part"]);
  });
  it("both fields are optional: no chart of today becomes invalid", () => {
    expect(errorsOf(brief())).toEqual([]);
  });
});

describe("words, not ids: a skill's title, an agent's summary, an alive proof's title (RFC 0004 §7)", () => {
  // The brief's agent `brief` and its alive proofs `ran`, `signed-in`. A skill shipped with the chart is added here.
  const brief = () => load("tests/fixtures/charts/pinned-brief");
  const both = { en: "Morning words", fr: "Mots du matin" };
  const fields = (c: unknown) => errorsOf(c).map(p => `${p.rule} ${p.field}`);
  it("each is optional: a chart without them stays valid", () => {
    const c = brief();
    expect(c.agents[0].summary).toBeUndefined();
    // A skill of its own goes to the agent that uses it (chart.skill-unlisted).
    expect(errorsOf({ ...c, skills: [{ slug: "notes", path: "skills/notes" }], agents: [{ ...c.agents[0], skills: ["notes"] }] })).toEqual([]);
  });
  it("in English and French, they pass", () => {
    const c = brief();
    c.agents[0].summary = both;
    c.proofs.alive[0].title = both;
    c.skills = [{ slug: "notes", path: "skills/notes", title: both }, { ref: "@someone/notes", version: "1.0.0", sha256: "a".repeat(64), title: both }];
    c.agents[0].skills = ["notes"];
    expect(errorsOf(c)).toEqual([]);
  });
  it("without one of the two languages, or not a text, chart.texts names the field", () => {
    for (const bad of [{ en: "Only English" }, { fr: "Seulement français" }, "Morning words", { en: "", fr: "" }, null]) {
      const c = brief();
      c.agents[0].summary = bad;
      c.proofs.alive[1].title = bad;
      c.skills = [{ slug: "notes", path: "skills/notes", title: bad }];
      c.agents[0].skills = ["notes"];
      expect(fields(c), JSON.stringify(bad)).toEqual(["chart.texts agents[0].summary", "chart.texts skills[0].title", "chart.texts proofs.alive[1].title"]);
    }
  });
  it("the JSON schema describes the three fields", () => {
    const defs = (SCHEMAS["alta.chart"] as any).$defs ?? (SCHEMAS["alta.chart"] as any).definitions;
    expect(defs.agent.properties.summary.description).toMatch(/English and French/);
    expect(defs.alive.properties.title.description).toMatch(/standard sentence/);
    const root = (SCHEMAS["alta.chart"] as any).properties;
    expect(root.skills.items.properties.title.description).toMatch(/SKILL\.md/);
  });
});
