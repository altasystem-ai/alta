// A chart of the repository as the engine works with it (core/charts/short.ts), with what its plugins bring, from its chart.json.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CHART_SCHEMA, CORE_TOOLS, shortOf } from "../../core/charts/short";
import { pluginSchema } from "../../core/plugins/plugin";
import { readChart } from "../../packages/sdk/src/node";

export const chartAt = (file: string | URL): any => readChart(dirname(file instanceof URL ? fileURLToPath(file) : file));
/** The chart.json of a folder as its author wrote it, for a test that writes a changed one. */
export const writtenAt = (dir: string): any => JSON.parse(readFileSync(join(dir, "chart.json"), "utf8"));
/** A JSON file; a chart.json as the engine works with it. */
export const readJson = (file: string | URL): any => (/(^|\/)chart\.json$/.test(String(file)) ? chartAt(file) : JSON.parse(readFileSync(file, "utf8")));
/** A chart in the engine's shape whose sign-ins, services and steps are written by hand. */
export const pinnedBrief = (): any => JSON.parse(readFileSync(new URL("../fixtures/pinned-brief.json", import.meta.url), "utf8"));

const TYPES = ["text", "time", "choice", "boolean", "number"];
const without = (o: any, ...keys: string[]) => Object.fromEntries(Object.entries(o).filter(([k, v]) => !keys.includes(k) && v !== undefined));
/**
 * Writes a chart given in the engine's shape as a chart.json: the core's fields in the core, every step, proof, repair and
 * automation as given in the engine's extension (`steps: "none"`, nothing worked out). The files of its agents are made
 * when missing. For a test that is about the engine, not about the format.
 */
export function writeShape(dir: string, c: any, spaces?: number): any {
  const agents: any = {}, engineAgents: any = {}, questions: any = {}, values: any = {}, pinned: any = {};
  // Its skills are in plugins of the chart, given to the agents that list them: `own`, or one of its own for a skill with a `when`.
  const inside = (s: any) => (s.when ? s.slug : "own"), plugins: any = { ...(c.plugins ?? {}) };
  for (const s of (c.skills ?? []).filter((s: any) => !s.plugin)) {
    const id = inside(s), at = join(dir, "plugins", id, "skills", s.slug);
    mkdirSync(at, { recursive: true });
    if (!existsSync(join(at, "SKILL.md"))) writeFileSync(join(at, "SKILL.md"), `---\nname: ${s.slug}\ndescription: ${s.title?.en ?? s.slug}.\n---\n\n# ${s.slug}\n`);
    writeFileSync(join(dir, "plugins", id, "plugin.json"), JSON.stringify({ $schema: pluginSchema("1.0.0", "plugin"), name: id }));
    if (s.when) plugins[id] = { when: { [s.when.value]: s.when.is } };
  }
  for (const a of c.agents ?? []) {
    const all = a.files?.length ? a.files : ["AGENTS.md"], own = all.find((f: any) => f.as === "AGENTS.md"), beside = all.filter((f: any) => typeof f === "object" && f !== own);
    const at = (own ? own.from : all.filter((f: any) => typeof f === "string")).map((f: string) => (f.includes("/") ? f : `agents/${a.id}/${f}`));
    for (const f of at) if (!existsSync(join(dir, f))) { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), `# ${a.id}\n`); }
    const allow = a.permissions?.tools?.allow ?? [], core = allow.filter((t: string) => CORE_TOOLS.includes(t) || /^mcp\.(?!alta\.)/.test(t)), more = allow.filter((t: string) => !core.includes(t));
    const need = (x: unknown, k: string) => (typeof x === "string" && x !== `need:${k}` ? { [k === "mind" ? "model" : k]: x.replace("need:", "").replace(/^mind/, "model") } : {});
    agents[a.id] = { instructions: at, ...(a.name ? { displayName: a.name } : {}), ...(a.summary ? { description: a.summary } : {}), ...(core.length ? { tools: core } : {}),
      ...(allow.includes("fs.read") ? {} : { deny: ["fs.read"] }), ...need(a.model, "mind"), ...need(a.channel, "channel"), ...(a.plugins || c.skills ? { plugins: [...(a.plugins ?? []), ...new Set((c.skills ?? []).filter((s: any) => !s.plugin && a.skills?.includes(s.slug)).map(inside))] } : {}) };
    engineAgents[a.id] = { ...(beside.length ? { files: beside.map((f: any) => f.beside ?? f) } : {}), ...(more.length ? { tools: more } : {}), ...(a.permissions?.exec ? { exec: a.permissions.exec } : {}), ...without(a, "id", "name", "summary", "files", "model", "channel", "permissions", "plugins", "skills") };
  }
  for (const [k, v] of Object.entries<any>(c.values ?? {})) {
    questions[k] = { ask: v.label ?? k, type: TYPES.includes(v.kind) ? v.kind : "text", ...without({ hint: v.hint, default: v.default ?? v.choices?.find((x: any) => x.recommended)?.id }), ...(v.required === false ? { optional: true } : {}),
      ...(v.choices ? { choices: Object.fromEntries(v.choices.filter((x: any) => !x.soon).map((x: any) => [x.id, x.hint ? { label: x.label, hint: x.hint } : x.label ?? x.id])) } : {}), ...(v.when ? { when: { [v.when.value]: v.when.is } } : {}) };
    const own = { ...(TYPES.includes(v.kind) ? {} : { kind: v.kind }), ...without(v, "kind", "label", "hint", "required", "default", "choices", "when") };
    if (Object.keys(own).length) values[k] = own;
  }
  // An agent whose model is written as it is: the model its need asks for.
  for (const a of c.agents ?? []) if (a.model?.id) pinned[a.id] = { model: a.model.id };
  const needs = Object.fromEntries(Object.entries<any>(c.needs ?? {}).map(([k, n]) => [k.replace(/^mind/, "model"), n === true ? {} : n]).concat(Object.values(pinned).map(n => ["model", n])));
  const others = Object.fromEntries(Object.keys(needs).filter(k => /^(model|channel)-/.test(k)).map(k => [k, {}]));
  const channels = Object.fromEntries((c.agents ?? []).flatMap((a: any) => (typeof a.channel === "string" ? [[a.channel.replace("need:", ""), {}]] : [])));
  const engine = { steps: "none", kind: c.kind, origin: c.origin, agents: engineAgents, values, needs, automations: Object.fromEntries((c.automations ?? []).map((a: any) => [a.key, without(a, "key")])),
    ...without(c, "$comment", "schema", "id", "version", "kind", "origin", "title", "summary", "why", "author", "license", "price", "homepage", "keywords", "categories", "icon", "changes", "status", "privacy", "connects", "output", "personalize", "capabilities", "agents", "values", "needs", "automations", "plugins", "extensions", "skills", "mcp") };
  const store = without({ why: c.why, categories: c.categories, changes: c.changes, status: c.status, privacy: c.privacy, connects: c.connects, price: c.price === "free" ? undefined : c.price });
  const extension = (o: any) => Object.fromEntries(Object.entries<any>(o).filter(([, v]) => v !== undefined && !(typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length)));
  const written = extension({ schema: CHART_SCHEMA, name: c.id, version: c.version ?? "0.1.0", displayName: c.title ?? c.id, description: c.summary ?? c.title ?? c.id, author: { name: c.author ?? "someone" }, license: c.license ?? "MIT", homepage: c.homepage, keywords: c.keywords,
    agents, needs: { ...others, ...channels }, questions, plugins,
    extensions: { ...extension({ "ai.altasystem.engine": extension(engine), "ai.altasystem.store": store, "ai.altasystem.output": without({ output: c.output, personalize: c.personalize }) }), ...(c.extensions ?? {}) } });
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "chart.json"), JSON.stringify(written, null, spaces ?? 2));
  const problems = shortOf(readChart(dir))?.problems ?? [];
  if (problems.length) throw new Error(`writeShape: ${c.id}: ${problems.map(p => `${p.field}: ${p.msg}`).join("\n")}`);
  return written;
}
