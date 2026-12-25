// The Agent Chart an author writes (rfcs/0000-agent-chart-core/core.md, `alta.chart/0.2`), read and turned into the chart
// the engine works with (core/charts/chart.ts): every step, its order, its undo, its proofs and the usual repairs are
// worked out here, and nowhere else. A field the format does not have is refused, with its place and what to write.
// Pure: the caller gives the folder's texts (`server/lib/chart-file.mjs`, `packages/sdk/src/node.ts`). The plugins stay
// as they are: core/plugins/expand.ts turns them into skills and servers afterwards.

import { TOOL_IDS } from "../runtimes/tools";
import { EXECUTORS } from "../runs/executors";
import { localityFloor } from "./external";
import { RENDER_NAMES } from "./marks";
import { repairKind } from "./repairs";

export const CHART_SCHEMA = "alta.chart/0.2";
/** What a chart says of itself in memory, once read: never written in a file, so that no file is taken for one already read. */
export const CHART_SHAPE = "alta.chart/engine";
/** The extensions this engine applies; any other is an app's to read (core/charts/extensions.ts), or refuses the chart when `requires` names it. */
export const ENGINE_EXTENSION = "ai.altasystem.engine", OUTPUT_EXTENSION = "ai.altasystem.output", STORE_EXTENSION = "ai.altasystem.store";
export const KNOWN_EXTENSIONS: readonly string[] = [ENGINE_EXTENSION, OUTPUT_EXTENSION, STORE_EXTENSION];

/** What is read of a chart folder: a text file by its path (undefined when it is not there), the folders of `plugins/` that hold a plugin.json, whether a file is there. */
export interface ShortFolder { text: (path: string) => string | undefined; has: (path: string) => boolean; plugins: string[] }
export interface ShortProblem { field: string; msg: string }

type Json = Record<string, unknown>;
type Said = string | Record<string, string>;
type Cond = Record<string, unknown>;
interface Choice { label: Said; hint?: Said }
interface Question { ask: Said; type: string; hint?: Said; choices?: Record<string, Said | Choice>; default?: string | number | boolean; optional?: boolean; when?: Cond }
interface Agent { instructions: string | string[]; displayName?: Said; description?: Said; plugins?: string[]; tools?: string[]; deny?: string[]; model?: string; channel?: string | false }
interface Schedule { daily?: string; every?: string; cron?: string; timezone?: string }
interface Automation { schedule: Schedule; prompt: string | { file: string }; agent?: string; title?: Said; when?: Cond }
interface Check { title: Said; automation?: string; late?: string; file?: string; url?: string; run?: string; when?: Cond }
interface Need { why?: Said; features?: string[]; strength?: string; optional?: boolean }

/** The tools of the core page; the engine's extension names the others. */
export const CORE_TOOLS = ["fs.read", "fs.write", "fs.edit", "shell.run", "web.search", "web.fetch", "web.browse", "channel.send", "agent.send"];
const FEATURES: Record<string, string[]> = { model: ["tools", "vision", "long-context", "json"], channel: ["push", "reply", "files", "voice", "buttons"] };
const STRENGTHS = ["light", "mid", "strong", "strongest"], TYPES = ["text", "number", "boolean", "time", "choice"], MARKS = ["owner", "language", "timezone"];
const KEYS: Record<string, readonly string[]> = {
  chart: ["schema", "name", "version", "description", "displayName", "author", "license", "homepage", "repository", "keywords", "agent", "agents", "plugins", "needs", "questions", "automations", "checks", "platforms", "requires", "extensions", "$schema"],
  author: ["name", "email", "url"], agent: ["instructions", "displayName", "description", "plugins", "tools", "deny", "model", "channel"],
  plugin: ["from", "versions", "asks", "names", "when"], need: ["why", "features", "strength", "optional"],
  question: ["ask", "type", "hint", "choices", "default", "optional", "when"], choice: ["label", "hint"],
  automation: ["schedule", "prompt", "agent", "title", "when"], check: ["title", "automation", "late", "file", "url", "run", "when"],
};
const ID = /^[a-z](?:-?[a-z0-9])*$/, EXTENSION = /^[a-z][a-z0-9]*(\.[a-z][a-z0-9-]*){1,4}$/, TIME = /^([01]\d|2[0-3]):[0-5]\d$/, SPAN = /^([1-9]\d{0,3})([mhd])$/;
const MCP = /^mcp\.[a-z0-9][a-z0-9_-]*\.(\*|[A-Za-z0-9][A-Za-z0-9_-]*)$/;
const MARK = /\{\{\s*([^{}]*?)\s*\}\}/g;

const isObj = (v: unknown): v is Json => !!v && typeof v === "object" && !Array.isArray(v);
const list = <T>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
const minutes = (s: string): number => { const m = SPAN.exec(s)!; return Number(m[1]) * { m: 1, h: 60, d: 1440 }[m[2] as "m" | "h" | "d"]; };
const kindOf = (id: string) => ["model", "channel"].find(k => id === k || id.startsWith(`${k}-`));
const choiceOf = (c: Said | Choice): Choice => (isObj(c) && "label" in c ? (c as unknown as Choice) : { label: c as Said });
/** A text in the two languages the engine shows: one string stands for both. */
const both = (t: Said): Record<string, string> => { if (typeof t === "string") return { en: t, fr: t }; const en = t.en ?? Object.values(t)[0]; return { ...t, en, fr: t.fr ?? en }; };

const RANGES = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]];
/** The values each field of a cron line allows, or undefined when it is not one. */
function cronSets(line: unknown): Set<number>[] | undefined {
  const fields = String(line).trim().split(/\s+/);
  if (fields.length !== 5) return undefined;
  const out: Set<number>[] = [];
  for (const [i, f] of fields.entries()) {
    const [lo, hi] = RANGES[i], set = new Set<number>();
    for (const part of f.split(",")) {
      const m = /^(\*|(\d+)(?:-(\d+))?)(?:\/(\d+))?$/.exec(part);
      if (!m) return undefined;
      const a = m[1] === "*" ? lo : Number(m[2]), b = m[1] === "*" ? hi : m[3] ? Number(m[3]) : m[4] ? hi : a, step = Number(m[4] ?? 1);
      if (a < lo || b > hi || a > b || !step) return undefined;
      for (let v = a; v <= b; v += step) set.add(i === 4 && v === 7 ? 0 : v);
    }
    out.push(set);
  }
  return out;
}
/** The longest wait between two planned runs of a cron line, in minutes. */
export function cronGap(line: string): number {
  const [min, hour, day, month, week] = cronSets(line)!, fields = line.trim().split(/\s+/), anyDay = fields[2] === "*", anyWeekday = fields[4] === "*";
  const times = [...hour].flatMap(h => [...min].map(m => h * 60 + m)).sort((a, b) => a - b);
  let last: number | undefined, gap = 0;
  for (let d = 0; d < 800; d++) {
    const at = new Date(Date.UTC(2027, 0, 1 + d)), inMonth = day.has(at.getUTCDate()), inWeek = week.has(at.getUTCDay());
    if (!month.has(at.getUTCMonth() + 1) || !(anyDay ? inWeek : anyWeekday ? inMonth : inMonth || inWeek)) continue;
    for (const t of times) { const now = d * 1440 + t; if (last !== undefined) gap = Math.max(gap, now - last); last = now; }
  }
  return gap || 1440 * 366;
}
/** How long after a run the next one is late, in hours: the longest wait between two, and how late one may start. */
export function lateAfter(s: Schedule, late?: string): number {
  const gap = s.daily ? 1440 : s.every ? minutes(s.every) : cronGap(s.cron!);
  return Math.max(1, Math.ceil((gap + (late ? minutes(late) : Math.min(120, gap))) / 60));
}

/** The problems of a chart an author wrote: where, and what to write. */
export function shortProblems(c: Json, folder?: ShortFolder): ShortProblem[] {
  const out: ShortProblem[] = [];
  const say = (field: string, msg: string) => void out.push({ field, msg });
  const keys = (o: Json, kind: string, at: string) => { for (const k of Object.keys(o)) if (!KEYS[kind].includes(k)) say(at ? `${at}.${k}` : k, `there is no field ${k} here; there are ${KEYS[kind].filter(x => x !== "$schema").join(", ")}`); };
  const object = (o: unknown, at: string, what: string): o is Json => { if (isObj(o)) return true; say(at, what); return false; };
  const text = (v: unknown, at: string, need = false) => {
    if (v === undefined) { if (need) say(at, "a text is needed here"); return; }
    if (typeof v === "string" ? !v.trim() : !(isObj(v) && Object.keys(v).length && Object.entries(v).every(([k, s]) => /^[a-z]{2}(-[A-Za-z]{2,4})?$/.test(k) && typeof s === "string" && s.trim()))) say(at, `a string, or one per language: { "en": "…", "fr": "…" }`);
  };
  const bool = (v: unknown, at: string) => { if (v !== undefined && typeof v !== "boolean") say(at, "true or false"); };
  const id = (k: string, at: string) => { if (!ID.test(k) || k.length > 32) say(at, `${k}: 1 to 32 lower-case letters, digits and single dashes, starting with a letter`); };
  const table = (o: unknown, at: string, kind: string, each: (k: string, v: Json, at: string) => void) => {
    if (o === undefined || !object(o, at, `an object: { "<id>": { … } }`)) return;
    for (const [k, v] of Object.entries(o)) { id(k, `${at}.${k}`); if (object(v, `${at}.${k}`, "an object")) { keys(v, kind, `${at}.${k}`); each(k, v, `${at}.${k}`); } }
  };
  const file = (p: unknown, at: string): string | undefined => {
    if (typeof p !== "string" || !p || p.startsWith("/") || p.includes("\\") || p.split("/").some(s => !s || s === "..")) { say(at, `${String(p)}: a path inside the chart, with /`); return undefined; }
    const t = folder?.text(p);
    if (folder && t === undefined) say(at, `${p} is not a text file of the chart`);
    return t;
  };

  keys(c, "chart", "");
  if (typeof c.name !== "string" || !ID.test(c.name) || c.name.length < 2 || c.name.length > 41 || c.name === "main") say("name", "2 to 41 lower-case letters, digits and single dashes, starting with a letter, and not main");
  if (!/^\d+\.\d+\.\d+$/.test(String(c.version ?? ""))) say("version", "three numbers, such as 1.0.0");
  text(c.description, "description", true); text(c.displayName, "displayName");
  if (c.author !== undefined && object(c.author, "author", "{ name, email?, url? }")) { keys(c.author, "author", "author"); if (typeof c.author.name !== "string") say("author.name", "a string"); }
  for (const k of ["license", "homepage", "repository"]) if (c[k] !== undefined && typeof c[k] !== "string") say(k, "a string");
  if (c.keywords !== undefined && !(Array.isArray(c.keywords) && c.keywords.every(k => typeof k === "string"))) say("keywords", "a list of strings");
  if (c.platforms !== undefined && !(Array.isArray(c.platforms) && c.platforms.length && c.platforms.every(p => ["macos", "linux", "windows"].includes(String(p))))) say("platforms", "a list among macos, linux, windows");

  const questions = isObj(c.questions) ? (c.questions as unknown as Record<string, Question>) : {};
  const asked = (k: string): Question | undefined => (Object.hasOwn(questions, k) && isObj(questions[k]) ? questions[k] : undefined);
  const allowed = (q: Question, v: unknown) => (q.type === "boolean" ? typeof v === "boolean" : q.type === "choice" ? isObj(q.choices) && typeof v === "string" && Object.hasOwn(q.choices, v) : q.type === "number" ? typeof v === "number" : q.type === "time" ? TIME.test(String(v)) : typeof v === "string");
  const when = (w: unknown, at: string, own?: string) => {
    if (w === undefined) return;
    if (!isObj(w) || Object.keys(w).length !== 1) { say(at, `one question and its answer: { "<question>": true }`); return; }
    const [[k, is]] = Object.entries(w), q = asked(k);
    if (!q) { say(at, `${k} is not a question of this chart`); return; }
    if (own !== undefined && (k === own || q.when !== undefined)) say(at, `${k}: the question it depends on is always asked, and is another one`);
    if (!list(is).length || list(is).some(v => !allowed(q, v))) say(at, `${JSON.stringify(is)} is not an answer of ${k}`);
  };
  const soon = (k: string): object => (((c.extensions as Json | undefined)?.[ENGINE_EXTENSION] as Json | undefined)?.values as Record<string, Json> | undefined)?.[k]?.soon ?? {};
  table(c.questions, "questions", "question", (k, q, at) => {
    text(q.ask, `${at}.ask`, true); text(q.hint, `${at}.hint`); bool(q.optional, `${at}.optional`); when(q.when, `${at}.when`, k);
    if (!TYPES.includes(String(q.type))) say(`${at}.type`, `one of ${TYPES.join(", ")}`);
    if (q.type === "choice" ? !isObj(q.choices) || Object.keys(q.choices).length + Object.keys(soon(k)).length < 2 : q.choices !== undefined) say(`${at}.choices`, `with "type": "choice" only: { "<id>": "its words", … }, two or more`);
    else if (isObj(q.choices)) for (const [i, t] of Object.entries(q.choices)) {
      const here = `${at}.choices.${i}`, said = choiceOf(t as Said);
      id(i, here); text(said.label, here, true); text(said.hint, `${here}.hint`); keys(said as unknown as Json, "choice", here);
    }
    if (q.default !== undefined && TYPES.includes(String(q.type)) && !allowed(q as unknown as Question, q.default)) say(`${at}.default`, `not an answer of type ${String(q.type)}`);
  });
  const beyond = isObj(c.extensions) && isObj(c.extensions[ENGINE_EXTENSION]), MORE: readonly string[] = beyond ? [...MARKS, ...RENDER_NAMES] : MARKS;
  const marks = (s: string, at: string) => {
    for (const [, m] of s.matchAll(MARK)) {
      const a = /^answers\.(.+)$/.exec(m)?.[1];
      if (a !== undefined ? !asked(a) : !MORE.includes(m)) say(at, a !== undefined ? `{{${m}}}: ${a} is not a question of this chart` : `{{${m}}} is not a mark: {{answers.<question>}}, ${MARKS.map(x => `{{${x}}}`).join(", ")}`);
    }
  };

  const needs = isObj(c.needs) ? c.needs : {};
  table(c.needs, "needs", "need", (k, n, at) => {
    const kind = kindOf(k);
    text(n.why, `${at}.why`); bool(n.optional, `${at}.optional`);
    if (!kind) { say(at, `${k}: a need is named after its kind, model or channel (model, model-fast)`); return; }
    if (n.features !== undefined && !(Array.isArray(n.features) && n.features.every(f => FEATURES[kind].includes(String(f))))) say(`${at}.features`, `a list among ${FEATURES[kind].join(", ")}`);
    if (n.strength !== undefined && (kind !== "model" || !STRENGTHS.includes(String(n.strength)))) say(`${at}.strength`, `for a model: ${STRENGTHS.join(", ")}`);
    if (n.optional && kind === "model") say(`${at}.optional`, "an agent cannot work without its model");
  });

  const plugins = folder?.plugins ?? (isObj(c.plugins) ? Object.keys(c.plugins) : []);
  table(c.plugins, "plugins", "plugin", (k, p, at) => { if (folder && !plugins.includes(k)) say(at, `there is no plugin in plugins/${k}/ (a folder with a plugin.json)`); when(p.when, `${at}.when`); });

  if (c.agent !== undefined && c.agents !== undefined) say("agents", "agent, or agents when they have names of their own, not both");
  const own: string[] = [], given = new Set<string>();
  const one = (k: string, a: Json, at: string) => {
    own.push(k);
    if (!list(a.instructions).length) say(`${at}.instructions`, "the file of its instructions, such as AGENTS.md");
    for (const p of list(a.instructions)) { const t = file(p, `${at}.instructions`); if (t !== undefined) marks(t, String(p)); }
    text(a.displayName, `${at}.displayName`); text(a.description, `${at}.description`);
    if (a.plugins !== undefined && !(Array.isArray(a.plugins) && (!folder || a.plugins.every(p => plugins.includes(String(p)))))) say(`${at}.plugins`, `a list among the folders of plugins/ (${plugins.join(", ") || "none"})`);
    for (const p of Array.isArray(a.plugins) ? a.plugins : plugins) given.add(String(p));
    for (const k of ["tools", "deny"]) {
      if (a[k] === undefined) continue;
      if (!Array.isArray(a[k])) { say(`${at}.${k}`, "a list of tools"); continue; }
      for (const t of a[k]) if (!CORE_TOOLS.includes(String(t)) && !MCP.test(String(t))) say(`${at}.${k}`, `${String(t)} is not a tool: ${CORE_TOOLS.join(", ")}, or mcp.<server>.<tool>`);
    }
    const model = String(a.model ?? "model"), channel = a.channel === false ? undefined : a.channel ?? (needs.channel ? "channel" : undefined);
    if (kindOf(model) !== "model" || (model !== "model" && !needs[model])) say(`${at}.model`, `${model} is not a need of kind model of this chart`);
    if (channel !== undefined && (kindOf(String(channel)) !== "channel" || !needs[String(channel)])) say(`${at}.channel`, `${String(channel)} is not a need of kind channel of this chart`);
    if (channel === undefined && list(a.tools).includes("channel.send")) say(`${at}.tools`, `channel.send needs a channel: add "needs": { "channel": {} }`);
    if (list(a.tools).includes("agent.send") && !(isObj(c.agents) && Object.keys(c.agents).length > 1)) say(`${at}.tools`, "agent.send needs another agent in this chart");
  };
  if (c.agent !== undefined && object(c.agent, "agent", `{ "instructions": "AGENTS.md" }`)) { keys(c.agent, "agent", "agent"); one(String(c.name), c.agent, "agent"); }
  table(c.agents, "agents", "agent", (k, a, at) => { if (k === "main") say(at, "main is the main agent of the machine: choose another id"); one(k, a, at); });
  if (own.length && !beyond) for (const p of plugins) if (!given.has(p)) say(`plugins.${p}`, `no agent uses it: add ${p} to the plugins of one`);

  const autos = isObj(c.automations) ? c.automations : {};
  table(c.automations, "automations", "automation", (_, a, at) => {
    text(a.title, `${at}.title`); when(a.when, `${at}.when`);
    const who = a.agent ?? (own.length > 1 ? undefined : own[0] ?? "main");
    if (who === undefined || (who !== "main" && !own.includes(String(who)))) say(`${at}.agent`, `one of ${[...own, "main"].join(", ")}`);
    const s = a.schedule, form = isObj(s) ? Object.keys(s).filter(x => x !== "timezone") : [];
    if (!isObj(s) || form.length !== 1 || !["daily", "every", "cron"].includes(form[0]) || ("timezone" in s && form[0] !== "cron")) say(`${at}.schedule`, `{ "daily": "09:00" }, { "every": "6h" } or { "cron": "0 8 * * 1-5" }`);
    else if (form[0] === "daily") {
      const d = String(s.daily), q = d.startsWith("$") ? asked(d.slice(1)) : undefined;
      if (d.startsWith("$")) {
        if (q?.type !== "time") say(`${at}.schedule.daily`, `${d}: a question of this chart of type time`);
        else if ((q.optional || q.when) && q.default === undefined) say(`${at}.schedule.daily`, `${d} may have no answer: give it a default`);
      } else if (!TIME.test(d)) say(`${at}.schedule.daily`, `HH:MM on 24 hours, or "$<question>"`);
    } else if (form[0] === "every") { if (!SPAN.test(String(s.every)) || minutes(String(s.every)) < 5) say(`${at}.schedule.every`, "5m or more: a number, then m, h or d"); }
    else {
      if (!cronSets(s.cron)) say(`${at}.schedule.cron`, "a cron line of five fields, in numbers");
      if (s.timezone !== undefined) try { new Intl.DateTimeFormat("en", { timeZone: String(s.timezone) }); } catch { say(`${at}.schedule.timezone`, `${String(s.timezone)} is not a time zone (Europe/Paris)`); }
    }
    if (isObj(a.prompt) && Object.keys(a.prompt).length === 1 && "file" in a.prompt) { const t = file(a.prompt.file, `${at}.prompt.file`); if (t !== undefined) marks(t, String(a.prompt.file)); }
    else if (typeof a.prompt === "string" && a.prompt.trim()) marks(a.prompt, `${at}.prompt`);
    else say(`${at}.prompt`, `what to do: a text, or { "file": "…" }`);
  });
  table(c.checks, "checks", "check", (_, x, at) => {
    text(x.title, `${at}.title`, true); when(x.when, `${at}.when`);
    if (["automation", "file", "url"].filter(f => x[f] !== undefined).length !== 1) say(at, "exactly one of automation, file or url");
    for (const f of ["automation", "run"]) if (x[f] !== undefined && !Object.hasOwn(autos, String(x[f]))) say(`${at}.${f}`, `${String(x[f])} is not an automation of this chart`);
    if ((x.automation !== undefined) !== (x.late !== undefined) || (x.late !== undefined && !SPAN.test(String(x.late)))) say(`${at}.late`, `a duration such as "3h", with automation and only with it`);
    if (x.file !== undefined && !(typeof x.file === "string" && x.file.startsWith("~/") && !x.file.split("/").includes(".."))) say(`${at}.file`, "a path that starts with ~/");
    if (x.url !== undefined && !/^http:\/\/127\.0\.0\.1:\d{2,5}(\/|$)/.test(String(x.url))) say(`${at}.url`, "http://127.0.0.1:<port>/…");
  });

  if (c.extensions !== undefined && object(c.extensions, "extensions", `{ "<name>": { … } }`)) for (const [k, v] of Object.entries(c.extensions)) { if (!EXTENSION.test(k)) say(`extensions.${k}`, "a domain written backwards: com.example.name"); object(v, `extensions.${k}`, "an object"); }
  if (c.requires !== undefined && !(Array.isArray(c.requires) && c.requires.every(k => EXTENSION.test(String(k))))) say("requires", "a list of names of extensions");
  else for (const k of list(c.requires as string[] | undefined)) if (!KNOWN_EXTENSIONS.includes(k)) say("requires", `this chart cannot work without ${k}, which Alta OS does not know`);
  if (!own.length && !plugins.length && !Object.keys(autos).length && !isObj(c.extensions)) say("", "a chart holds a plugin, an agent or an automation");
  return out;
}

const needId = (id: string) => (kindOf(id) === "model" ? id.replace(/^model/, "mind") : id);
const cond = (w: Cond | undefined) => { if (!w) return {}; const [[value, is]] = Object.entries(w); return { when: { value, is: list(is) } }; };
const cut = (s: string) => s.slice(0, 32).replace(/-+$/, "");
/** The step that makes an agent or turns an automation on: the names an extension may give in its `requires`. */
export const agentStep = (id: string) => cut(`agent-${id}`), automationStep = (id: string) => cut(`auto-${id}`);

/** The chart the engine works with, from one without a problem. */
export function chartOfShort(c: Json, folder?: ShortFolder): Json {
  const ext = (isObj(c.extensions) ? c.extensions : {}) as Record<string, Json>;
  const own = ext[ENGINE_EXTENSION] ?? {}, shop = ext[STORE_EXTENSION] ?? {}, made = ext[OUTPUT_EXTENSION] ?? {}, name = String(c.name);
  const title = both((c.displayName ?? name) as Said), about = both(c.description as Said);
  const written = (c.agent ? { [name]: c.agent } : c.agents ?? {}) as Record<string, Agent>;
  const plugins = folder?.plugins ?? Object.keys(isObj(c.plugins) ? c.plugins : {}), needs: Record<string, Need> = { ...Object.fromEntries(Object.values(written).map(a => [a.model ?? "model", {}])), ...(c.needs as Record<string, Need> | undefined) };
  const steps = list(own.parts as Json[] | undefined), first = steps.filter(p => !p.last).map(p => String(p.id));
  const parts: Json[] = [], ready: Json[] = [], alive: Json[] = [], repairs: Json[] = [];

  const moreAgents = (own.agents ?? {}) as Record<string, Json>, moreAutomations = (own.automations ?? {}) as Record<string, Json>;
  const agents = Object.entries(written).map(([id, a]) => {
    const { files, tools: otherTools, exec, when, ...more } = moreAgents[id] ?? {};
    const model = a.model ?? "model", channel = a.channel === false ? undefined : a.channel ?? (needs.channel ? "channel" : undefined);
    const deny = a.deny ?? [], tools = [...new Set(["fs.read", ...(channel ? ["channel.send"] : []), ...(a.tools ?? []), ...list(otherTools as string[] | undefined)])].filter(t => !deny.includes(t));
    const via = channel && `need:${needId(channel)}`, uses = a.plugins ?? plugins;
    parts.push({ id: agentStep(id), do: "agent.create", args: { agent: id }, requires: [...first, `need:${needId(model)}`, ...(channel && !needs[channel].optional ? [via] : [])], undo: "archive", ...(when ? { when } : {}), proof: [{ type: "agent", id }] });
    if (!when) ready.push({ type: "agent", id });
    return {
      id, name: a.displayName ? both(a.displayName) : c.agent ? title : both(id), summary: a.description ? both(a.description) : about,
      files: [{ as: "AGENTS.md", from: list(a.instructions) }, ...list(files as string[] | undefined)], model: `need:${needId(model)}`, ...(via ? { channel: via } : {}), ...(uses.length ? { plugins: uses } : {}),
      // Every tool the list leaves out is refused by name too: a runtime that reads one of the two lists is as strict.
      permissions: { tools: { allow: tools, deny: [...new Set([...TOOL_IDS.filter(t => !tools.includes(t)), ...deny])] }, ...(exec ? { exec } : {}), ...(via ? { channels: [via] } : {}) },
      ...(when ? { when } : {}), ...more,
    };
  });

  const autos = Object.entries((c.automations ?? {}) as unknown as Record<string, Automation>), checks = Object.entries((c.checks ?? {}) as unknown as Record<string, Check>);
  const keyOf = (k: string) => typeof moreAutomations[k]?.key === "string" ? moreAutomations[k].key as string : (k === name || k.startsWith(`${name}-`) ? k : `${name}-${k}`), again = (k: string) => cut(`again-${k}`);
  const automations = autos.map(([k, a]) => {
    const key = keyOf(k), agent = a.agent ?? Object.keys(written)[0] ?? "main", s = a.schedule;
    parts.push({ id: automationStep(k), do: "automation.enable", args: { key }, requires: agent === "main" ? first : [agentStep(agent)], undo: "auto", ...cond(a.when), proof: [{ type: "automation", key, enabled: true }] });
    if (!checks.some(([, x]) => x.automation === k)) alive.push({ id: cut(`ran-${k}`), title: both(a.title ?? { en: `${k} runs on time`, fr: `${k} tourne à l'heure` }), check: { type: "automation", key, ranWithinHours: lateAfter(s) }, every: "1h", ...cond(a.when), part: automationStep(k), repair: [again(k)] });
    return { key, title: both(a.title ?? k), agent, schedule: s.cron ? { cron: s.cron, tz: s.timezone ?? "owner" } : s, message: typeof a.prompt === "string" ? { text: a.prompt } : a.prompt.file, spends: "model", ...cond(a.when), ...moreAutomations[k] };
  });
  // One the core has no word for (started by a program, not by the clock) is whole in the extension, its step too.
  automations.push(...Object.entries(moreAutomations).filter(([k]) => !autos.some(([a]) => a === k)).map(([k, a]) => ({ key: k, ...a }) as typeof automations[number]));
  for (const [k, x] of checks) {
    const check = x.automation ? { type: "automation", key: keyOf(x.automation), ranWithinHours: lateAfter(autos.find(([a]) => a === x.automation)![1].schedule, x.late) } : x.file ? { type: "file", path: x.file } : { type: "service", url: x.url };
    const run = x.run ?? x.automation;
    alive.push({ id: k, title: both(x.title), check, every: "1h", ...cond(x.when), ...(run ? { part: automationStep(run), repair: [again(run)] } : {}) });
  }
  for (const [k] of autos) if (alive.some(x => (x.repair as string[] | undefined)?.includes(again(k)))) repairs.push({ id: again(k), kind: "automation.rerun", args: { key: keyOf(k) } });
  if (!agents.length) ready.push(...automations.slice(0, autos.length).filter(a => !a.when).map(a => ({ type: "automation", key: a.key, enabled: true })));

  const needsOut = Object.fromEntries(Object.entries(needs).map(([id, n]) => [needId(id), { ...(id === "model" || id === "channel" ? {} : { kind: kindOf(id) === "model" ? "mind" : "channel" }), ...(n.why ? { why: both(n.why) } : {}), ...(n.features ? { features: n.features } : {}), ...(n.strength ? { tier: n.strength } : {}), ...(n.optional ? { optional: true } : {}) }]));
  for (const [id, n] of Object.entries(needs)) if (kindOf(id) === "channel" && !n.optional) ready.push({ type: "need", id });

  const rules = (own.values ?? {}) as Record<string, Json>;
  const values = Object.fromEntries(Object.entries((c.questions ?? {}) as unknown as Record<string, Question>).map(([k, q]) => {
    const { soon, choices: moreOf, ...more } = rules[k] ?? {};
    const choices = q.choices && [
      ...Object.entries(q.choices).map(([id, x]) => { const { label, hint } = choiceOf(x); return { id, label: both(label), ...(hint ? { hint: both(hint) } : {}), ...(q.default === id ? { recommended: true } : {}), ...(moreOf as Record<string, Json> | undefined)?.[id] }; }),
      ...Object.entries((soon ?? {}) as Record<string, Said>).map(([id, label]) => ({ id, label: both(label), soon: true })),
    ];
    return [k, { kind: q.type, label: both(q.ask), ...(q.hint ? { hint: both(q.hint) } : {}), ...(choices ? { choices } : {}), ...(q.default !== undefined ? { default: q.default } : {}), ...(q.optional ? { required: false } : {}), ...cond(q.when), ...more }];
  }));
  const declared = (isObj(c.plugins) ? c.plugins : {}) as Record<string, Json>, words = (o: Json) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === "label" || k === "hint" ? both(v as Said) : v]));
  const pluginsOut = Object.fromEntries(plugins.map(p => { const { when, asks, ...d } = declared[p] ?? {}; return [p, { ...d, ...(isObj(asks) ? { asks: Object.fromEntries(Object.entries(asks).map(([n, a]) => [n, isObj(a) ? words(a) : a])) } : {}), ...cond(when as Cond | undefined), ...(own.plugins as Record<string, Json> | undefined)?.[p] }]; }));

  const { parts: _parts, proofs, repairs: moreRepairs, needs: moreNeeds, values: _values, agents: _agents, automations: _automations, plugins: _plugins, steps: madeBy, ...rest } = own;
  const proven = (proofs ?? {}) as Record<string, Json[]>;
  const platforms = list((c.platforms as string[] | undefined) ?? ["macos", "linux"]);
  const chart: Json = {
    schema: CHART_SHAPE, id: name, version: c.version, kind: agents.length > 1 ? "team" : agents.length ? "agent" : plugins.length && !autos.length && !own.package && !steps.length ? "skill" : "module", title, summary: about,
    author: (c.author as Json | undefined)?.name ?? "unknown", license: c.license ?? "LicenseRef-Unknown", price: "free", origin: "community",
    ...(c.homepage ? { homepage: c.homepage } : {}), ...(c.keywords ? { keywords: c.keywords } : {}), ...(folder?.has("assets/icon.png") ? { icon: "assets/icon.png" } : {}),
    support: { platforms: platforms.map(os => ({ os })), hosted: platforms.includes("linux") ? "ok" : "no" },
    ...shop, ...made, ...rest,
  };
  const put = (k: string, v: object | undefined) => { if (v && Object.keys(v).length) chart[k] = v; };
  put("extensions", Object.fromEntries(Object.entries(ext).filter(([k]) => !KNOWN_EXTENSIONS.includes(k))));
  for (const [id, n] of Object.entries((moreNeeds ?? {}) as Record<string, Json>)) needsOut[needId(id)] = { ...needsOut[needId(id)], ...n };
  put("needs", needsOut); put("values", values); put("plugins", pluginsOut); put("agents", agents); put("automations", automations);
  if (chart.kind === "content" && !proven.ready) ready.push({ type: "chart", id: name });
  // `steps: "none"`: the engine's installer creates what the chart names, which is only read here.
  if (madeBy === "none") {
    parts.length = 0; repairs.length = 0;
    alive.splice(0, alive.length, ...agents.map(a => ({ id: cut(`${a.id}-present`), title: { en: `${a.name.en} is there`, fr: `${a.name.fr} est là` }, check: { type: "agent", id: a.id }, every: "1h" })));
    ready.splice(0, ready.length, ...ready.filter(p => p.type === "agent"));
  }
  chart.parts = [...steps.filter(p => !p.last), ...parts, ...steps.filter(p => p.last).map(({ last: _, ...p }) => p)];
  chart.proofs = { ...(proven.installed ? { installed: proven.installed } : {}), ready: [...ready, ...(proven.ready ?? [])], ...(alive.length || proven.alive ? { alive: [...alive, ...(proven.alive ?? [])] } : {}) };
  if (chart.status) { delete chart.parts; delete chart.proofs; }
  put("repairs", [...repairs, ...list(moreRepairs as Json[] | undefined)]);
  // The rights its steps need of the server, and whether it goes online.
  const uses = [...((chart.parts ?? []) as Json[]).map(p => p.do), ...Object.values((chart.signins ?? {}) as Record<string, Json>).map(s => s.use), ...((chart.repairs ?? []) as Json[]).map(r => repairKind(r.kind)?.executor)];
  chart.capabilities = [...new Set(uses.map(u => EXECUTORS.find(e => e.id === u)?.cap).filter(Boolean))];
  if (chart.kind !== "content" && chart.kind !== "bundle") chart.locality ??= localityFloor(chart as Parameters<typeof localityFloor>[0]).level;
  return chart;
}

const SHORT = Symbol.for("alta.short");
/** What the author wrote, and its problems, when a chart comes from the short format. */
export const shortOf = (c: unknown): { written: Json; problems: ShortProblem[] } | undefined => (isObj(c) ? (c as { [SHORT]?: { written: Json; problems: ShortProblem[] } })[SHORT] : undefined);
/** Whether the level of a short chart was worked out here, its author having said nothing of it. */
export function localityUnsaid(c: unknown): boolean {
  const written = shortOf(c)?.written, ext = isObj(written?.extensions) ? written.extensions[ENGINE_EXTENSION] : undefined;
  return !!written && !(isObj(ext) && "locality" in ext) && isObj(c) && "locality" in c;
}
/** The words the core has for a field of the engine's shape: `agents[0].name` is `agents.<id>.displayName`. */
const CORE_FIELD: Record<string, string> = { name: "displayName", summary: "description", files: "instructions", message: "prompt", label: "ask", kind: "type", required: "optional" };
/**
 * Where the author finds a field of the engine's shape in the chart.json written: an agent, an automation, a question, a
 * need or a check by its id, what is in an extension with its path there. As given when nothing written matches it
 * (a step worked out, what a plugin brings).
 */
export function writtenField(chart: unknown, field: string): string {
  const written = shortOf(chart)?.written, c = chart as Json;
  if (!written || !field) return field;
  const ext = (isObj(written.extensions) ? written.extensions : {}) as Record<string, Json>, own = ext[ENGINE_EXTENSION] ?? {};
  const inOwn = (path: string) => `extensions.${ENGINE_EXTENSION}.${path}`, has = (o: unknown, k: string): o is Json => isObj(o) && Object.hasOwn(o, k);
  const [, root, i0, k0, rest = ""] = /^([\w-]+)(?:\[(\d+)\]|\.([\w-]+))?(.*)$/.exec(field) ?? [], at = i0 ?? k0;
  if (!root) return field;
  /** A field of an entry the core knows: in the core under its word, else in the extension's entry of the same id. */
  const entry = (group: string, id: string, base: string) => {
    const [, first = "", more = ""] = /^\.([\w-]+)(.*)$/.exec(rest) ?? [], core = CORE_FIELD[first] ?? first, there = has(own[group], id) ? own[group][id] : undefined;
    const node = base === "agent" ? written.agent : (written[base.split(".")[0]] as Json | undefined)?.[id];
    if (!first || has(node, core)) return `${base}${first ? `.${core}${more}` : ""}`;
    return has(there, first) || !isObj(node) ? inOwn(`${group}.${id}${rest}`) : `${base}${rest}`;
  };
  if (root === "agents" && at !== undefined) {
    const id = String((c.agents as Json[] | undefined)?.[Number(at)]?.id), base = written.agent ? "agent" : `agents.${id}`;
    const list = /^\.permissions\.tools(\.(allow|deny))?/.exec(rest);
    if (list) return has((own.agents as Json | undefined)?.[id], "tools") && list[2] !== "deny" ? inOwn(`agents.${id}.tools`) : `${base}.${list[2] === "deny" ? "deny" : "tools"}`;
    return entry("agents", id, base);
  }
  if (root === "automations" && at !== undefined) {
    const id = Object.keys(isObj(written.automations) ? written.automations : {})[Number(at)];
    return id ? entry("automations", id, `automations.${id}`) : inOwn(`automations.${String((c.automations as Json[] | undefined)?.[Number(at)]?.key)}${rest}`);
  }
  if (root === "values" && at !== undefined) return entry("values", at, `questions.${at}`);
  if (root === "needs" && at !== undefined) {
    const id = Object.keys(isObj(written.needs) ? written.needs : {}).find(k => needId(k) === at);
    return id ? entry("needs", id, `needs.${id}`) : inOwn(`needs.${at.replace(/^mind/, "model")}${rest}`);
  }
  if ((root === "parts" || root === "repairs") && at !== undefined) {
    const id = (c[root] as Json[] | undefined)?.[Number(at)]?.id, i = Array.isArray(own[root]) ? (own[root] as Json[]).findIndex(p => p.id === id) : -1;
    return i >= 0 ? inOwn(`${root}[${i}]${rest}`) : field;
  }
  if (root === "proofs" && at !== undefined) {
    const [, i, more = ""] = /^\[(\d+)\](.*)$/.exec(rest) ?? [], list = (own.proofs as Json | undefined)?.[at];
    if (i === undefined) return Array.isArray(list) ? inOwn(field) : field;
    const said = ((c.proofs as Json | undefined)?.[at] as Json[] | undefined)?.[Number(i)];
    if (at === "alive" && has(written.checks, String(said?.id))) return `checks.${String(said!.id)}${more}`;
    const j = Array.isArray(list) ? list.findIndex(p => JSON.stringify(p) === JSON.stringify(said)) : -1;
    return j >= 0 ? inOwn(`proofs.${at}[${j}]${more}`) : field;
  }
  const head = { id: "name", title: "displayName", summary: "description", support: has(own, "support") ? "support" : "platforms" }[root] ?? root;
  for (const [k, v] of Object.entries(ext)) if (KNOWN_EXTENSIONS.includes(k) && has(v, root)) return `extensions.${k}.${field}`;
  return head === root ? field : head;
}
/** Reads a chart.json of the short format. With a problem, only its name and its version are given: nothing can be done with it. */
export function fromShort(c: Json, folder?: ShortFolder): Json {
  const problems = shortProblems(c, folder);
  return { ...(problems.length ? { schema: CHART_SHAPE, id: c.name, version: c.version } : chartOfShort(c, folder)), [SHORT]: { written: c, problems } };
}
/** What a chart.json gives once parsed: read when it is of the format, as it is otherwise (its schema then says what it is). */
export const readChartJson = (c: unknown, folder: () => ShortFolder): Json | undefined => (!isObj(c) || c.schema === CHART_SHAPE ? undefined : c.schema === CHART_SCHEMA ? fromShort(c, folder()) : c);
/** The folder `fromShort` reads, over the files of a chart by relative path (`ChartEnv.files`). */
export const shortFolderOf = (files: Record<string, { text?: string; escapes?: boolean }>): ShortFolder => ({
  text: p => (files[p]?.escapes ? undefined : files[p]?.text), has: p => files[p] !== undefined,
  plugins: Object.keys(files).map(p => /^plugins\/([^/]+)\/plugin\.json$/.exec(p)?.[1]).filter((p): p is string => !!p).sort(),
});
