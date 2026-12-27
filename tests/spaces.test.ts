// Spaces and chart instances (RFC 0020, docs/standards/alta-spaces-0.1.md): the id of a space, the spaces file and its
// rules, the scope of a chart and the rules of its `space`, the names an instance's objects take in the runtime, the
// roles of a space, the `space` of an event and the spaces of the machine's document. Pure: no disk but the examples.
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_SPACE, isSpaceId, RESERVED_SPACE_IDS } from "../core/spaces/space-id";
import {
  altaServerName, chartScope, chartSpaceProblems, checkSpaces, connectionsDiffer, connectionsMissing, defaultSpaces, instanceId, parseInstanceId,
  rolesMissing, rolesNeeded, rolesOf, rolesTaken, runtimeName, scopeChanged, spaceIdProblem, spaceOfRuntimeName, spacesProblems, SPACE_REFUSALS,
  ALTA_SERVER_NAME, RUNTIME_AGENT_NAME, runtimeNamesTooLong,
} from "../core/spaces/spaces";
import { checkChart, chartRuleOf, chartWarnings, OWNER_RENDER_NAMES, widenings, type Chart } from "../core/charts/chart";
import { CONDITION_REASONS } from "../core/charts/conditions";
import { riskOf } from "../core/charts/risk";
import { checkEvent } from "../core/events/events";
import { checkSystem, emptyDocument, releaseScope, spaceRows, systemProblems } from "../core/system/document";
import { validate } from "../packages/sdk/src/kinds";
import { readChartFolder } from "../packages/sdk/src/node";
import { RULES, ruleInfo } from "../packages/sdk/src/rules";
import { SCHEMAS, validateSchema } from "../packages/sdk/src/schemas";
import { chartWithoutPlugins } from "./helpers/chart";
import { readJson, writtenAt } from "./helpers/charts";

const ROOT = join(__dirname, "..");
const json = (p: string) => readJson(join(ROOT, p));
const SPACES = () => json("examples/spaces/spaces.json");
const SOCIAL = (): Chart => json("examples/chart-agent/social-posts/chart.json");
/** The lead with its shared server in `mcp`, what the rules of a space read; LEAD_WRITTEN: with its plugin, as its author wrote it. */
const LEAD = (): Chart => chartWithoutPlugins("examples/chart-agent/space-lead");
const LEAD_WRITTEN = (): any => writtenAt(join(ROOT, "examples/chart-agent/space-lead"));
const spaceRules = (d: unknown) => spacesProblems(d).map(p => p.rule);
const chartRules = (c: unknown) => checkChart(c).map(x => chartRuleOf(x));
const edit = <T>(x: T, f: (d: any) => void): T => { const d = structuredClone(x); f(d); return d; };

describe("the id of a space", () => {
  it("the grammar, no --, no dash at the end, not reserved; default is an id", () => {
    for (const ok of ["default", "atelier-nord", "a1", "x".repeat(32)]) expect(isSpaceId(ok), ok).toBe(true);
    for (const bad of ["a", "Atelier", "1a", "a--b", "a-", "x".repeat(33), ...RESERVED_SPACE_IDS, 3, null]) expect(isSpaceId(bad), String(bad)).toBe(false);
    expect(DEFAULT_SPACE).toBe("default");
    expect(spaceIdProblem("a--b")).toMatch(/no --/);
    expect(spaceIdProblem("all")).toMatch(/reserved/);
    expect(spaceIdProblem("atelier-nord")).toBeUndefined();
  });
});

describe("alta.spaces/0.1", () => {
  it("the example, and the file of a machine where the owner made no space, are valid", () => {
    expect(checkSpaces(SPACES())).toEqual([]);
    expect(checkSpaces(defaultSpaces("2026-12-14T10:00:00Z"))).toEqual([]);
    expect(validateSchema(SCHEMAS["alta.spaces"], SPACES())).toEqual([]);
  });
  it("spaces.format: the format, default first, 1 to 16 spaces, a title, a date, bindings, talk, sites", () => {
    expect(spaceRules(null)).toEqual(["spaces.format"]);
    expect(spaceRules(edit(SPACES(), d => { d.format = "alta.spaces/1"; }))).toEqual(["spaces.format"]);
    expect(spaceRules(edit(SPACES(), d => { d.spaces.reverse(); }))).toEqual(["spaces.format"]);
    expect(spaceRules(edit(SPACES(), d => { d.spaces.shift(); }))).toEqual(["spaces.format"]);
    expect(spaceRules(edit(SPACES(), d => { for (let i = 0; i < 15; i++) d.spaces.push({ ...d.spaces[1], id: `s${i}x` }); }))).toEqual(["spaces.format"]);
    expect(spaceRules(edit(SPACES(), d => { d.spaces[1].title = "two\nlines"; }))).toEqual(["spaces.format"]);
    expect(spaceRules(edit(SPACES(), d => { d.spaces[1].title = "x".repeat(61); }))).toEqual(["spaces.format"]);
    expect(spaceRules(edit(SPACES(), d => { d.spaces[1].createdAt = "today"; }))).toEqual(["spaces.format"]);
    expect(spaceRules(edit(SPACES(), d => { d.spaces[1].bindings = { channel: "claude" }; }))).toEqual(["spaces.format"]);
    expect(spaceRules(edit(SPACES(), d => { d.spaces[1].bindings = { feelings: "telegram" }; }))).toEqual(["spaces.format"]);
    expect(spaceRules(edit(SPACES(), d => { d.spaces[1].talk[0].for = "everyone"; }))).toEqual(["spaces.format"]);
    expect(spaceRules(edit(SPACES(), d => { d.spaces[1].talk[0].provider = "claude"; }))).toEqual(["spaces.format"]);
    expect(spaceRules(edit(SPACES(), d => { d.spaces[1].talk = [1, 2, 3, 4, 5].map(i => ({ ...d.spaces[1].talk[0], id: `g${i}` })); }))).toEqual(["spaces.format"]);
    expect(spaceRules(edit(SPACES(), d => { d.spaces[1].sites.push({ ...d.spaces[1].sites[0] }); }))).toEqual(["spaces.format"]);
    expect(spaceRules(edit(SPACES(), d => { d.spaces[1].sites[0].host = "*.instagram.com"; }))).toEqual(["spaces.format"]);
    expect(spaceRules(edit(SPACES(), d => { d.spaces[1].secret = "x"; }))).toEqual(["spaces.format"]);
  });
  it("spaces.id: outside the grammar, reserved, with --, or listed twice", () => {
    for (const id of ["Atelier", "all", "a--b", "atelier-"]) expect(spaceRules(edit(SPACES(), d => { d.spaces[1].id = id; })), id).toEqual(["spaces.id"]);
    expect(spaceRules(edit(SPACES(), d => { d.spaces.push({ ...d.spaces[1] }); }))).toEqual(["spaces.id"]);
  });
  it("alta lint detects the file by its format and locates each problem", () => {
    expect(validate(SPACES()).kind).toBe("spaces");
    expect(validate(edit(SPACES(), d => { d.spaces[1].id = "all"; })).problems.map(p => `${p.rule} ${p.field}`)).toEqual(["spaces.id spaces[1].id"]);
    expect(validate({ format: "alta.spaces/0.1" }).problems.map(p => `${p.rule} ${p.field}`)).toEqual(["spaces.format spaces"]);
  });
});

describe("the scope of a chart and its `space`", () => {
  it("default: space for an agent or a team chart, machine for every other; a system chart is always machine", () => {
    expect(chartScope({ kind: "agent" })).toBe("space");
    expect(chartScope({ kind: "team" })).toBe("space");
    expect(chartScope({ kind: "module" })).toBe("machine");
    expect(chartScope({ kind: "module", space: { scope: "space" } })).toBe("space");
    expect(chartScope({ kind: "agent", space: { scope: "machine" } })).toBe("machine");
    expect(chartScope({ kind: "team", services: [{ id: "web" }] })).toBe("machine");
    // A chart written before spaces whose agent reads the machine's memory stays valid: it is of the machine scope.
    expect(chartScope({ kind: "agent", agents: [{ permissions: { tools: { allow: ["mcp.gbrain.recall"] } } }] })).toBe("machine");
    expect(chartScope({ kind: "system", space: { scope: "space" } })).toBe("machine");
  });
  it("the examples are valid", () => {
    expect(checkChart(SOCIAL())).toEqual([]);
    expect(checkChart(LEAD())).toEqual([]);
    expect(chartWarnings(SOCIAL()).filter(w => /mcp-tool/.test(w))).toEqual([]);
    expect(validateSchema(SCHEMAS["alta.chart"], writtenAt(join(ROOT, "examples/chart-agent/social-posts")))).toEqual([]);
    expect(validateSchema(SCHEMAS["alta.chart"], LEAD_WRITTEN())).toEqual([]);
  });
  it("chart.space: each malformed case", () => {
    const bad = (f: (d: any) => void) => chartRules(edit(SOCIAL(), f));
    expect(bad(d => { d.space.extra = 1; })).toContain("chart.space");
    expect(bad(d => { d.space.scope = "world"; })).toContain("chart.space");
    expect(bad(d => { d.kind = "skill"; d.space = { scope: "space" }; })).toContain("chart.space");
    expect(bad(d => { d.space = { scope: "space" }; d.services = [{ id: "web", label: "web", port: 8080 }]; })).toContain("chart.space");
    expect(bad(d => { d.space.roles = { Lead: "writer" }; })).toContain("chart.space");
    expect(bad(d => { d.space.roles = { member: "writer" }; })).toContain("chart.space");
    expect(bad(d => { d.space.roles = { a1: "writer", b1: "writer", c1: "writer", d1: "writer", e1: "writer" }; })).toContain("chart.space");
    expect(bad(d => { d.space.roles = { marketing: "nobody" }; })).toContain("chart.space");
    expect(bad(d => { d.space.roles = { marketing: "writer", sales: "writer" }; })).toContain("chart.space");
    expect(bad(d => { d.space.requires = ["marketing"]; })).toContain("chart.space");
    expect(bad(d => { d.space.scope = "machine"; })).toContain("chart.space");
    expect(bad(d => { d.space.uses = ["posts"]; })).toContain("chart.space");
    expect(bad(d => { d.mcp = { posts: { from: { url: "https://mcp.example.com/posts" }, share: "machine" } }; d.space.uses = undefined; })).toContain("chart.space");
  });
  it("chart.space-cross: the machine's memory in a chart of space scope; share in a chart of the machine scope", () => {
    expect(chartRules(edit(SOCIAL(), d => { d.space.scope = "space"; d.agents[0].permissions.tools.allow.push("mcp.gbrain.recall"); }))).toEqual(["chart.space-cross"]);
    expect(chartRules(edit(SOCIAL(), d => { d.space = { uses: ["mcp:gbrain"] }; }))).toContain("chart.space-cross");
    expect(chartRules(edit(LEAD(), d => { d.space = { scope: "machine" }; }))).toEqual(["chart.space-cross"]);
    // The same said on the plugin that brings the server.
    const files = readChartFolder(join(ROOT, "examples/chart-agent/space-lead"));
    expect(checkChart(edit(LEAD_WRITTEN(), d => { d.extensions["ai.altasystem.engine"].space = { scope: "machine" }; }), { files }).map(x => chartRuleOf(x))).toEqual(["chart.space-cross"]);
    // A chart of the machine scope keeps the machine's memory.
    expect(chartRules(edit(SOCIAL(), d => { d.space = { scope: "machine" }; d.agents[0].permissions.tools.allow = ["mcp.gbrain.recall"]; }))).toEqual([]);
  });
  it("chart.name-dash: an agent id, an automation key, an MCP server id, a role or a flow id with --", () => {
    expect(chartSpaceProblems({ kind: "agent", agents: [{ id: "a--b" }] }).map(p => p.rule)).toEqual(["chart.name-dash"]);
    expect(chartSpaceProblems({ kind: "agent", automations: [{ key: "x--y" }] }).map(p => p.rule)).toEqual(["chart.name-dash"]);
    expect(chartSpaceProblems({ kind: "module", mcp: { "a--b": {} } }).map(p => p.rule)).toEqual(["chart.name-dash"]);
    expect(chartSpaceProblems({ kind: "agent", agents: [{ id: "w" }], space: { roles: { "a--b": "w" } } }).map(p => p.rule)).toEqual(["chart.name-dash"]);
    expect(chartSpaceProblems({ kind: "module", flows: ["flows/a--b"] }).map(p => p.rule)).toEqual(["chart.name-dash"]);
  });
  it("chart.mcp-alta, widened: a server id alta-…, an agent naming an instance's Alta server", () => {
    expect(chartRules(edit(LEAD(), d => { d.mcp = { "alta-posts": d.mcp.posts }; d.agents[0].permissions.tools.allow = ["channel.send"]; }))).toContain("chart.mcp-alta");
    expect(chartRules(edit(SOCIAL(), d => { d.agents[0].permissions.tools.allow.push("mcp.alta-5b6da94d4a.event_emit"); }))).toEqual(["chart.mcp-alta"]);
    expect(chartRules(edit(LEAD(), d => { d.origin = "alta"; d.source = undefined; d.mcp.posts = { from: { alta: "events" }, share: "space" }; }))).toContain("chart.mcp-alta");
  });
  it("chart.mcp-tool counts a server of space.uses as declared", () => {
    const off = edit(SOCIAL(), d => { delete d.space.uses; });
    expect(chartWarnings(off).some(w => /mcp\.posts\.list_posts.*chart\.mcp-tool/.test(w))).toBe(true);
  });
  it("the render marks space and space_title are always known", () => {
    expect(OWNER_RENDER_NAMES).toContain("space");
    expect(OWNER_RENDER_NAMES).toContain("space_title");
    const files = readChartFolder(join(ROOT, "examples/chart-agent/space-lead"));
    expect(checkChart(LEAD_WRITTEN(), { files, folder: "space-lead" })).toEqual([]);
    expect(chartWarnings(LEAD_WRITTEN(), { files, folder: "space-lead" }).filter(w => /render/.test(w))).toEqual([]);
  });
  it("a new role, a role required, a shared server used: a widening", () => {
    const old = edit(SOCIAL(), d => { d.space = {}; });
    expect(widenings(old, SOCIAL())).toEqual(expect.arrayContaining(["role marketing:writer", "requires role lead", "uses posts"]));
    expect(widenings(SOCIAL(), SOCIAL())).toEqual([]);
  });
  it("risk.space-shell: an agent of a space that runs programs can read every space's files", () => {
    const shell = edit(SOCIAL(), d => { d.agents[0].permissions.tools = { allow: ["shell.run"], deny: [] }; });
    expect(riskOf(shell).reasons.map(r => r.rule)).toContain("risk.space-shell");
    expect(riskOf(shell).level).toBe("high");
    expect(riskOf(edit(shell, d => { d.space = { scope: "machine" }; })).reasons.map(r => r.rule)).not.toContain("risk.space-shell");
    expect(riskOf(SOCIAL()).reasons.map(r => r.rule)).not.toContain("risk.space-shell");
  });
});

describe("the refused examples", () => {
  const DIR = "examples/spaces/_refused";
  const want: Record<string, string> = {
    "space-malformed": "chart.space", "space-machine-roles": "chart.space", "space-cross": "chart.space-cross", "name-dash": "chart.core",
    "mcp-alta-instance": "chart.mcp-alta", "spaces.reserved-id.json": "spaces.id", "spaces.default-not-first.json": "spaces.format",
    "system.space-not-listed.json": "system.space",
    // Projects (RFC 0029).
    "project-agents": "chart.project-scope", "project-kit-unknown": "chart.project-kit", "project-mark": "chart.project-mark",
    "spaces.project-path.json": "spaces.projects", "system.project-path.json": "system.project",
  };
  it("each new rule refuses its example, and only its rule", () => {
    expect(readdirSync(join(ROOT, DIR)).sort()).toEqual(Object.keys(want).sort());
    for (const [name, rule] of Object.entries(want)) {
      const path = join(ROOT, DIR, name);
      const folder = statSync(path).isDirectory();
      const doc = folder ? writtenAt(path) : json(`${DIR}/${name}`);
      const r = validate(doc, folder ? { chartFiles: readChartFolder(path), chartFolder: name } : {});
      expect(r.ok, name).toBe(false);
      expect([...new Set(r.problems.map(p => p.rule))], name).toEqual([rule]);
    }
  });
  it("the schema refuses the spaces files the core refuses for their shape", () => {
    for (const f of ["spaces.reserved-id.json", "spaces.project-path.json"]) expect(validateSchema(SCHEMAS["alta.spaces"], json(`${DIR}/${f}`)).length, f).toBeGreaterThan(0);
  });
});

describe("names in the runtime", () => {
  it("the id as written in the machine scope and in default, <space>--<id> elsewhere", () => {
    expect(runtimeName("machine", "writer")).toBe("writer");
    expect(runtimeName("default", "writer")).toBe("writer");
    expect(runtimeName("atelier-nord", "writer")).toBe("atelier-nord--writer");
    // 64 characters in all, the space, `--` and the id included (OpenClaw's limit on an agent id).
    expect(RUNTIME_AGENT_NAME.test(runtimeName("x".repeat(32), "y".repeat(30)))).toBe(true);
    expect(RUNTIME_AGENT_NAME.test(runtimeName("x".repeat(32), "y".repeat(31)))).toBe(false);
    expect(runtimeNamesTooLong("x".repeat(32), { agents: [{ id: "y".repeat(30) }, { id: "z".repeat(31) }], automations: [{ key: "k" }], mcp: { linear: {} } }))
      .toEqual([{ kind: "agent", id: "z".repeat(31), name: `${"x".repeat(32)}--${"z".repeat(31)}`, max: 64 }, { kind: "mcp", id: "linear", name: `${"x".repeat(32)}--linear`, max: 30 }]);
    expect(runtimeNamesTooLong("default", { agents: [{ id: "z".repeat(32) }] })).toEqual([]);
    expect(spaceOfRuntimeName("atelier-nord--writer")).toEqual({ space: "atelier-nord", id: "writer" });
    expect(spaceOfRuntimeName("writer")).toBeNull();
    expect(spaceOfRuntimeName("default--writer")).toBeNull();
  });
  it("an instance's Alta server: alta- and 10 hex digits of sha256(<scope>/<chart>)", () => {
    expect(altaServerName("atelier-nord", "social-posts")).toBe("alta-5b6da94d4a");
    expect(altaServerName("machine", "flows-inngest")).toBe("alta-0d5c4c777b");
    expect(ALTA_SERVER_NAME.test(altaServerName("default", "social-posts"))).toBe(true);
    expect(altaServerName("default", "social-posts")).not.toBe(altaServerName("atelier-nord", "social-posts"));
  });
  it("an instance's id: <space or machine>/<chart>", () => {
    expect(instanceId("atelier-nord", "social-posts")).toBe("atelier-nord/social-posts");
    expect(parseInstanceId("machine/flows-inngest")).toEqual({ scope: "machine", chart: "flows-inngest" });
    for (const bad of ["all/x1", "atelier-nord", "a--b/xy", 3]) expect(parseInstanceId(bad), String(bad)).toBeNull();
  });
});

describe("the roles of a space", () => {
  const lead = { id: "space-lead", kind: "agent", space: { roles: { lead: "director" } }, mcp: LEAD().mcp };
  const social = { id: "social-posts", kind: "agent", space: SOCIAL().space };
  it("who holds each role; a role already held; a role missing; a role another instance needs", () => {
    expect(rolesOf([lead, social])).toEqual({ lead: { chart: "space-lead", agent: "director" }, marketing: { chart: "social-posts", agent: "writer" } });
    expect(rolesTaken({ id: "other-lead", space: { roles: { lead: "boss" } } }, [lead, social])).toEqual([{ role: "lead", chart: "space-lead", agent: "director" }]);
    expect(rolesTaken(lead, [lead, social])).toEqual([]);
    expect(rolesMissing(social, [social])).toEqual(["lead"]);
    expect(rolesMissing(social, [lead, social])).toEqual([]);
    expect(rolesNeeded(lead, [lead, social])).toEqual([{ chart: "social-posts", role: "lead" }]);
    expect(rolesNeeded(social, [lead, social])).toEqual([]);
  });
  it("a shared server: missing without its declarer, declared another way", () => {
    expect(connectionsMissing(social, [social])).toEqual(["posts"]);
    expect(connectionsMissing(social, [lead, social])).toEqual([]);
    const other = { id: "other", mcp: { posts: { ...LEAD().mcp!.posts, from: { url: "https://elsewhere.example.com/mcp" } } } };
    expect(connectionsDiffer(other, [lead])).toEqual([{ server: "posts", chart: "space-lead" }]);
    expect(connectionsDiffer(lead, [lead])).toEqual([]);
  });
  it("a scope changed by an upgrade; the reasons and refusals are closed lists", () => {
    expect(scopeChanged({ kind: "agent" }, { kind: "agent", space: { scope: "machine" } })).toBe(true);
    expect(scopeChanged({ kind: "agent" }, { kind: "agent", space: { roles: { lead: "x1" } } })).toBe(false);
    for (const r of ["RoleMissing", "RoleTaken", "ConnectionMissing"]) expect(CONDITION_REASONS as readonly string[]).toContain(r);
    expect(SPACE_REFUSALS).toEqual(["SpaceMissing", "SpaceExists", "SpacesFull", "RoleTaken", "RoleNeeded", "ConnectionDiffers", "ScopeChanged", "InstancesLeft", "DefaultSpace", "NameTooLong", "TalkExists", "TalkFull", "TalkUnsupported", "MainChanged", "ProjectExists", "ProjectsFull", "ProjectPathTaken", "ProjectPathRefused", "ProjectMissing"]);
  });
});

describe("the space of an event", () => {
  const ev = (x: Record<string, unknown> = {}) => ({ schema: "alta.event/0.1", id: "evt-000001", name: "custom.post.ready", at: "2026-12-14T11:00:00Z", source: "poster", data: {}, ...x });
  it("an envelope field, a space id, never a fact", () => {
    expect(checkEvent(ev())).toEqual([]);
    expect(checkEvent(ev({ space: "atelier-nord" }))).toEqual([]);
    expect(checkEvent(ev({ space: "all" }))).toEqual(["space must be a space id (absent for the machine scope)"]);
    expect(checkEvent(ev({ data: { space: "atelier-nord" } }))).toEqual(["data.space: the space of an event is a field of the envelope (space), never a fact"]);
    expect(validateSchema(SCHEMAS["alta.event"], ev({ space: "atelier-nord" }))).toEqual([]);
    expect(validateSchema(SCHEMAS["alta.event"], ev({ space: "a--b" })).length).toBeGreaterThan(0);
  });
  it("a space no longer there; a chart's event in a space where it has no instance", () => {
    expect(checkEvent(ev({ space: "gone" }), undefined, { spaces: ["default", "atelier-nord"] })).toEqual(["space: gone is not a space of this machine"]);
    const chartEv = ev({ name: "chart.social-posts.post.ready", space: "atelier-nord" });
    const declared = { "chart.social-posts.post.ready": { needs: [], may: [] } };
    expect(checkEvent(chartEv, declared, { spaces: ["default", "atelier-nord"], instances: ["atelier-nord/social-posts"] })).toEqual([]);
    expect(checkEvent(chartEv, declared, { spaces: ["default", "atelier-nord"], instances: ["default/social-posts"] })).toEqual(["space: the chart social-posts has no instance in atelier-nord"]);
  });
});

describe("the spaces of the machine's document", () => {
  const DOC = () => json("examples/system/system-spaces.json");
  const sysRules = (d: unknown) => [...new Set(systemProblems(d).map(p => p.rule))];
  it("the example is valid, against the core and the schema; an empty document lists default", () => {
    expect(checkSystem(DOC())).toEqual([]);
    expect(validateSchema(SCHEMAS["alta.system"], DOC())).toEqual([]);
    expect(emptyDocument("mac-mini", "2026-12-14T11:00:00Z").spaces).toEqual([{ id: "default", title: "This machine", sync: "unknown", health: "unknown", roles: {} }]);
    expect(checkSystem(emptyDocument("mac-mini", "2026-12-14T11:00:00Z"))).toEqual([]);
  });
  it("system.space: each case", () => {
    // With no spaces, the sites of atelier-nord name a space the document does not list either.
    expect(sysRules(edit(DOC(), d => { delete d.spaces; }))).toEqual(["system.space", "system.connection"]);
    expect(sysRules(edit(DOC(), d => { d.spaces.reverse(); }))).toEqual(["system.space"]);
    expect(sysRules(edit(DOC(), d => { d.spaces.push({ ...d.spaces[1] }); }))).toContain("system.space");
    expect(sysRules(edit(DOC(), d => { d.releases[1].space = "elsewhere"; d.releases[1].objects[0].id = "mac-mini/elsewhere/space-lead/agent/director"; }))).toContain("system.space");
    expect(sysRules(edit(DOC(), d => { d.todo[0].space = "elsewhere"; }))).toEqual(["system.space"]);
    expect(sysRules(edit(DOC(), d => { d.spaces[1].roles.lead.chart = "morning-brief"; }))).toEqual(["system.space"]);
    expect(sysRules(edit(DOC(), d => { d.spaces[1].roles.marketing = { ...d.spaces[1].roles.lead }; }))).toEqual(["system.space"]);
    expect(sysRules(edit(DOC(), d => { d.spaces[1].missing = [{ chart: "social-posts", role: "lead" }]; }))).toEqual(["system.space"]);
    expect(sysRules(edit(DOC(), d => { d.spaces[1].health = "healthy"; }))).toEqual(["system.space"]);
    expect(sysRules(edit(DOC(), d => { d.spaces[1].title = "x".repeat(61); }))).toEqual(["system.space"]);
  });
  it("system.id: one chart once per space, and an object id says its release's space", () => {
    expect(sysRules(edit(DOC(), d => { d.releases[0].objects[0].id = "mac-mini/default/social-posts/agent/writer"; }))).toEqual(["system.id"]);
    const twice = edit(DOC(), d => { d.releases.push({ ...structuredClone(d.releases[1]) }); });
    expect(sysRules(twice)).toContain("system.id");
    // The same chart in two spaces is two instances.
    const two = edit(DOC(), d => {
      const r = structuredClone(d.releases[1]);
      r.space = "default"; r.objects[0].id = "mac-mini/default/space-lead/agent/director";
      d.releases.push(r);
      d.spaces[0] = { ...d.spaces[0], sync: "synced", health: "healthy", roles: { lead: { chart: "space-lead", agent: "director" } } };
    });
    expect(checkSystem(two)).toEqual([]);
  });
  it("a space's projects (RFC 0029 §8): id, title and axes, never a path; a project instance names a project of its space", () => {
    const withProjects = edit(DOC(), d => { d.spaces[1].projects = [{ id: "site", title: "Site", sync: "unknown", health: "unknown" }]; });
    expect(checkSystem(withProjects)).toEqual([]);
    expect(sysRules(edit(withProjects, d => { d.spaces[1].projects[0].path = "/Users/me/code/site"; }))).toEqual(["system.project"]);
    expect(sysRules(edit(withProjects, d => { d.spaces[1].projects.push({ ...d.spaces[1].projects[0] }); }))).toEqual(["system.project"]);
    expect(sysRules(edit(withProjects, d => { d.spaces[1].projects[0].id = "Site"; }))).toEqual(["system.project"]);
    // The same chart in its space and in one of its projects is two instances; a project not of its space is refused.
    const inProject = edit(withProjects, d => {
      const r = structuredClone(d.releases[1]); r.project = "site";
      r.objects = r.objects.map((o: { id: string }) => ({ ...o, id: o.id.replace(`/${r.chart}/`, `/${r.chart}@site/`) }));
      d.releases.push(r);
      d.spaces[1].projects[0] = { ...d.spaces[1].projects[0], sync: r.sync, health: r.health };
    });
    expect(checkSystem(inProject)).toEqual([]);
    expect(sysRules(edit(inProject, d => { d.releases[d.releases.length - 1].project = "app"; }))).toContain("system.project");
    expect(sysRules(edit(inProject, d => { d.todo[0].project = "app"; }))).toContain("system.project");
    expect(sysRules(edit(inProject, d => { const r = d.releases[d.releases.length - 1]; r.objects[0].id = r.objects[0].id.replace("@site/", "/"); }))).toContain("system.id");
  });
  it("spaceRows: the axes of its releases, its roles, what is missing; releaseScope reads a record before spaces", () => {
    const releases = [{ chart: "social-posts", space: "atelier-nord", sync: "synced" as const, health: "healthy" as const }];
    const rows = spaceRows([{ id: "atelier-nord", title: "Atelier Nord" }], releases, [SOCIAL()]);
    expect(rows.map(r => r.id)).toEqual(["default", "atelier-nord"]);
    expect(rows[1]).toEqual({ id: "atelier-nord", title: "Atelier Nord", sync: "synced", health: "healthy", roles: { marketing: { chart: "social-posts", agent: "writer" } }, missing: [{ chart: "social-posts", role: "lead" }] });
    expect(releaseScope(SOCIAL(), {})).toBe("default");
    expect(releaseScope(SOCIAL(), { space: "atelier-nord" })).toBe("atelier-nord");
    expect(releaseScope({ kind: "module" }, null)).toBe("machine");
  });
});

describe("the rules for humans", () => {
  it("each new rule has its fix and its standard", () => {
    for (const id of ["chart.space", "chart.space-cross", "chart.name-dash", "spaces.format", "spaces.id", "system.space"]) {
      const r = ruleInfo(id);
      expect(r, id).toBeTruthy();
      expect(r!.fix, id).toMatch(/\.$/);
    }
    expect(RULES.filter(r => r.standard === "spaces").map(r => r.id)).toEqual(["spaces.format", "spaces.id", "spaces.projects"]);
  });
});

describe("the main agent's name", () => {
  it("its chart's words, the value it names as chosen, else a fixed word", async () => {
    const { mainName } = await import("../core/spaces/spaces");
    expect(mainName({ name: { en: "Ada", fr: "Ada" } })).toEqual({ en: "Ada", fr: "Ada" });
    expect(mainName({ name: "$name" }, { name: "Nova" })).toEqual({ en: "Nova", fr: "Nova" });
    expect(mainName({ name: "$name" }, { name: "  " })).toEqual({ en: "Main agent", fr: "Agent principal" });
    expect(mainName({ name: "$name" })).toEqual({ en: "Main agent", fr: "Agent principal" });
    expect(mainName(undefined)).toEqual({ en: "Main agent", fr: "Agent principal" });
  });
});
