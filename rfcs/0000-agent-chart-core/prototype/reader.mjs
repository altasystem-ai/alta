// The reader of an Agent Chart 0.2 (../core.md), a prototype: it reads the folder, runs nothing, and says every
// problem with its rule, its place and what to write instead. The plugins are read by the engine's own reader
// (core/plugins/, branch of RFC 0073): nothing here says again what Agent Plugins says.

import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { basename, join, resolve, sep } from "node:path";
import { core } from "../../../server/lib/core.mjs";
import { readPluginFolder } from "../../../server/lib/plugin-files.mjs";

const { judgePlugin, isPin } = await core("plugins/policy.ts");

export const SCHEMA = "alta.chart/0.2";
export const TOOLS = ["fs.read", "fs.write", "fs.edit", "shell.run", "web.search", "web.fetch", "web.browse", "channel.send", "agent.send"];
export const NEEDS = { model: ["tools", "vision", "long-context", "json"], channel: ["push", "reply", "files", "voice", "buttons"] };
export const STRENGTHS = ["light", "mid", "strong", "strongest"];
export const TYPES = ["text", "number", "boolean", "time", "choice"];
export const MARKS = ["owner", "language", "timezone"];
const KEYS = {
  chart: ["$schema", "schema", "name", "version", "description", "displayName", "author", "license", "homepage", "repository", "keywords", "agent", "agents", "plugins", "needs", "questions", "automations", "checks", "platforms", "requires", "extensions"],
  author: ["name", "email", "url"],
  agent: ["instructions", "displayName", "description", "plugins", "tools", "deny", "model", "channel"],
  plugin: ["from", "versions", "asks", "when"], from: ["git", "commit", "path", "sha256"], asked: ["label", "hint", "secret", "optional"],
  need: ["why", "features", "strength", "optional"],
  question: ["ask", "type", "hint", "choices", "default", "optional", "when"],
  automation: ["schedule", "prompt", "agent", "title", "when"],
  check: ["title", "automation", "late", "file", "url", "run", "when"],
};
export const ID = /^[a-z](?:-?[a-z0-9])*$/;
const EXTENSION = /^[a-z][a-z0-9]*(\.[a-z][a-z0-9-]*){1,4}$/;
const MCP = /^mcp\.[a-z0-9][a-z0-9_-]*\.(\*|[A-Za-z0-9][A-Za-z0-9_-]*)$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const SPAN = /^([1-9]\d{0,3})([mhd])$/;
const MARK = /\{\{\s*([^{}]*?)\s*\}\}/g;
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
/** The minutes of a duration such as "6h". */
export const minutesOf = s => { const m = SPAN.exec(s); return Number(m[1]) * { m: 1, h: 60, d: 1440 }[m[2]]; };
/** The kind of a need, from its id: `model`, `channel-alerts`. */
export const needKind = id => Object.keys(NEEDS).find(k => id === k || id.startsWith(`${k}-`));

const RANGES = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]];
/** The values each field of a cron line allows, or undefined when it is not one. */
export function cronFields(line) {
  const fields = String(line).trim().split(/\s+/);
  if (fields.length !== 5) return undefined;
  const out = fields.map((f, i) => {
    const [lo, hi] = RANGES[i], set = new Set();
    for (const part of f.split(",")) {
      const m = /^(\*|(\d+)(?:-(\d+))?)(?:\/(\d+))?$/.exec(part);
      if (!m) return undefined;
      const a = m[1] === "*" ? lo : Number(m[2]), b = m[1] === "*" ? hi : m[3] ? Number(m[3]) : m[4] ? hi : a, step = Number(m[4] ?? 1);
      if (a < lo || b > hi || a > b || !step) return undefined;
      for (let v = a; v <= b; v += step) set.add(i === 4 && v === 7 ? 0 : v);
    }
    return set;
  });
  return out.some(x => !x) ? undefined : { sets: out, anyDay: fields[2] === "*", anyWeekday: fields[4] === "*" };
}

/** The longest wait between two planned runs of a cron line, in minutes, over a little more than a year. */
export function cronGap(line) {
  const { sets: [min, hour, day, month, week], anyDay, anyWeekday } = cronFields(line);
  const times = [...hour].flatMap(h => [...min].map(m => h * 60 + m)).sort((a, b) => a - b);
  let last, gap = 0;
  for (let d = 0; d < 800; d++) {
    const at = new Date(Date.UTC(2027, 0, 1 + d)), inMonth = day.has(at.getUTCDate()), inWeek = week.has(at.getUTCDay());
    if (!month.has(at.getUTCMonth() + 1) || !(anyDay ? inWeek : anyWeekday ? inMonth : inMonth || inWeek)) continue;
    for (const t of times) { const now = d * 1440 + t; if (last !== undefined) gap = Math.max(gap, now - last); last = now; }
  }
  return gap || 1440 * 366;
}

/** The words of a choice, and the sentence under it: a choice is a text, or `{ label, hint? }`. */
export const choiceOf = c => (isObj(c) && "label" in c ? c : { label: c });

/** Reads a chart folder: `{ ok, problems, warnings, chart, agents, plugins, texts }`. */
export function readChart(folder, { trustPrograms = false } = {}) {
  const dir = resolve(folder), problems = [], warnings = [];
  const say = (rule, at, msg) => problems.push({ rule, at, msg });
  const warn = (rule, at, msg) => warnings.push({ rule, at, msg });
  const end = more => ({ ok: !problems.length, problems, warnings, dir, ...more });
  let c;
  try { c = JSON.parse(readFileSync(join(dir, "chart.json"), "utf8")); } catch (e) { say("json", "chart.json", existsSync(join(dir, "chart.json")) ? `not JSON: ${e.message}` : "the file is missing"); return end({}); }
  if (!isObj(c)) { say("json", "chart.json", "one JSON object"); return end({}); }
  if (c.schema !== SCHEMA) { say("schema", "schema", `write "schema": "${SCHEMA}"`); return end({ chart: c }); }

  const keys = (o, kind, at) => { for (const k of Object.keys(o)) if (!KEYS[kind].includes(k)) say("unknown-field", at ? `${at}.${k}` : k, `this format has no field ${k} here; it has ${KEYS[kind].filter(x => x !== "$schema").join(", ")}`); };
  const object = (o, at, what) => { if (isObj(o)) return true; say("type", at, what); return false; };
  const text = (v, at, need = false) => {
    if (v === undefined) { if (need) say("text", at, "a text is required here"); return; }
    if (typeof v === "string" ? !v.trim() : !(isObj(v) && Object.keys(v).length && Object.entries(v).every(([k, s]) => /^[a-z]{2}(-[A-Za-z]{2,4})?$/.test(k) && typeof s === "string" && s.trim()))) say("text", at, `a string, or one per language: { "en": "…", "fr": "…" }`);
  };
  const bool = (v, at) => { if (v !== undefined && typeof v !== "boolean") say("type", at, "true or false"); };
  const id = (k, at) => { if (!ID.test(k) || k.length > 32) say("id", at, `${k}: 1 to 32 lower-case letters, digits and single dashes, starting with a letter`); };
  const table = (o, at, kind, each) => {
    if (o === undefined) return {};
    if (!object(o, at, `an object: { "<id>": { … } }`)) return {};
    for (const [k, v] of Object.entries(o)) { if (kind !== "plugin") id(k, `${at}.${k}`); if (object(v, `${at}.${k}`, "an object")) { keys(v, kind, `${at}.${k}`); each(k, v, `${at}.${k}`); } }
    return o;
  };
  const file = (p, at) => {
    if (typeof p !== "string" || !p || p.startsWith("/") || p.includes("\\") || p.split("/").some(s => !s || s === "..")) { say("path", at, `${String(p)}: a path inside the chart, with /`); return undefined; }
    const f = join(dir, p);
    if (!statSync(f, { throwIfNoEntry: false })?.isFile()) { say("path", at, `${p} is not a file of the chart`); return undefined; }
    if (!realpathSync(f).startsWith(realpathSync(dir) + sep)) { say("path", at, `${p} leaves the chart`); return undefined; }
    return readFileSync(f, "utf8");
  };

  keys(c, "chart", "");
  if (typeof c.name !== "string" || !ID.test(c.name) || c.name.length < 2 || c.name.length > 41) say("name", "name", "2 to 41 lower-case letters, digits and single dashes, starting with a letter");
  else if (c.name === "main") say("name", "name", "main is the main agent of the host: choose another name");
  else if (basename(dir) !== c.name) say("name", "name", `the folder is named ${basename(dir)}: it has the name of the chart`);
  if (!/^\d+\.\d+\.\d+$/.test(c.version ?? "")) say("version", "version", "three numbers, such as 1.0.0");
  text(c.description, "description", true); text(c.displayName, "displayName");
  if (c.author !== undefined && object(c.author, "author", "{ name, email?, url? }")) { keys(c.author, "author", "author"); if (typeof c.author.name !== "string") say("type", "author.name", "a string"); }
  for (const k of ["license", "homepage", "repository"]) if (c[k] !== undefined && typeof c[k] !== "string") say("type", k, "a string");
  if (c.keywords !== undefined && !(Array.isArray(c.keywords) && c.keywords.every(k => typeof k === "string"))) say("type", "keywords", "a list of strings");
  if (c.platforms !== undefined && !(Array.isArray(c.platforms) && c.platforms.length && c.platforms.every(p => ["macos", "linux", "windows"].includes(p)))) say("platforms", "platforms", "a list among macos, linux, windows");

  // ---- questions and conditions
  const questions = isObj(c.questions) ? c.questions : {};
  const allowed = (q, v) => (q.type === "boolean" ? typeof v === "boolean" : q.type === "choice" ? Object.hasOwn(q.choices ?? {}, v) : q.type === "number" ? typeof v === "number" : q.type === "time" ? TIME.test(v) : typeof v === "string");
  const when = (w, at, own) => {
    if (w === undefined) return;
    if (!isObj(w) || Object.keys(w).length !== 1) { say("when", at, `one question and its answer: { "<question>": true }`); return; }
    const [[q, is]] = Object.entries(w), asked = Object.hasOwn(questions, q) ? questions[q] : undefined;
    if (!isObj(asked)) { say("when", at, `${q} is not a question of this chart`); return; }
    if (own !== undefined && (q === own || asked.when !== undefined)) say("when", at, `${q}: a question may only follow one that is always asked`);
    const list = Array.isArray(is) ? is : [is];
    if (!list.length || list.some(v => !allowed(asked, v))) say("when", at, `${JSON.stringify(is)} is not an answer of ${q}`);
  };
  table(c.questions, "questions", "question", (k, q, at) => {
    text(q.ask, `${at}.ask`, true); text(q.hint, `${at}.hint`); bool(q.optional, `${at}.optional`); when(q.when, `${at}.when`, k);
    if (!TYPES.includes(q.type)) say("question", `${at}.type`, `one of ${TYPES.join(", ")}`);
    if (q.type === "choice" ? !isObj(q.choices) || Object.keys(q.choices).length < 2 : q.choices !== undefined) say("question", `${at}.choices`, `with "type": "choice" only: { "<id>": "its words", … }, two or more`);
    else if (q.choices) for (const [i, t] of Object.entries(q.choices)) {
      const here = `${at}.choices.${i}`, { label, hint, ...rest } = choiceOf(t);
      id(i, here); text(label, here, true); text(hint, `${here}.hint`);
      for (const x of Object.keys(rest)) say("unknown-field", `${here}.${x}`, `a choice is a text, or { label, hint? }`);
    }
    if (q.default !== undefined && TYPES.includes(q.type) && !allowed(q, q.default)) say("question", `${at}.default`, `not an answer of type ${q.type}`);
  });
  const marks = (s, at) => {
    for (const [, m] of s.matchAll(MARK)) {
      const a = /^answers\.(.+)$/.exec(m);
      if (a ? !Object.hasOwn(questions, a[1]) : !MARKS.includes(m)) say("mark", at, a ? `{{${m}}}: ${a[1]} is not a question of this chart` : `{{${m}}} is not a mark: {{answers.<question>}}, ${MARKS.map(x => `{{${x}}}`).join(", ")}`);
    }
  };
  /** "$hour" → the question `hour`, of this type. */
  const answer = (v, type, at) => {
    const q = questions[v.slice(1)];
    if (!isObj(q)) say("answer", at, `${v}: ${v.slice(1)} is not a question of this chart`);
    else if (q.type !== type) say("answer", at, `${v} must be a question of type ${type}`);
    else if ((q.optional || q.when) && q.default === undefined) say("answer", at, `${v} may have no answer: give it a default`);
  };

  // ---- needs
  const needs = { ...table(c.needs, "needs", "need", (k, n, at) => {
    const kind = needKind(k);
    text(n.why, `${at}.why`); bool(n.optional, `${at}.optional`);
    if (!kind) { say("need", at, `${k}: a need is named after its kind, ${Object.keys(NEEDS).join(" or ")} (model, model-fast)`); return; }
    if (n.features !== undefined && !(Array.isArray(n.features) && n.features.every(f => NEEDS[kind].includes(f)))) say("need", `${at}.features`, `a list among ${NEEDS[kind].join(", ")}`);
    if (n.strength !== undefined && (kind !== "model" || !STRENGTHS.includes(n.strength))) say("need", `${at}.strength`, `for a model: ${STRENGTHS.join(", ")}`);
    if (n.optional && kind === "model") say("need", `${at}.optional`, "an agent cannot work without its model");
  }) };

  // ---- plugins: the folders of plugins/, and what the chart adds
  const folders = existsSync(join(dir, "plugins")) ? readdirSync(join(dir, "plugins")).filter(n => existsSync(join(dir, "plugins", n, "plugin.json"))).sort() : [];
  if (folders.length > 16) say("plugin", "plugins", "16 plugins at most");
  const added = table(c.plugins, "plugins", "plugin", (k, p, at) => {
    if (!folders.includes(k)) say("plugin", at, `there is no plugin in plugins/${k}/ (a folder with a plugin.json)`);
    when(p.when, `${at}.when`);
    if (p.from !== undefined && object(p.from, `${at}.from`, "{ git, commit, path?, sha256 }")) {
      keys(p.from, "from", `${at}.from`);
      if (!/^https:\/\/[^\s@]+$/.test(p.from.git ?? "")) say("plugin", `${at}.from.git`, "an https address");
      if (!/^[0-9a-f]{40}$/.test(p.from.commit ?? "")) say("plugin", `${at}.from.commit`, "the 40 characters of the commit");
      if (!/^[0-9a-f]{64}$/.test(p.from.sha256 ?? "")) say("plugin", `${at}.from.sha256`, "the digest of its files, 64 characters");
    }
    if (p.versions !== undefined && object(p.versions, `${at}.versions`, `{ "npm:<package>": "1.2.3" }`)) for (const [n, v] of Object.entries(p.versions)) { const m = /^(npm|pypi):.+$/.exec(n); if (!m || !isPin(m[1], v)) say("plugin", `${at}.versions.${n}`, `"npm:<package>" or "pypi:<package>", with an exact version`); }
    if (p.asks !== undefined && object(p.asks, `${at}.asks`, `{ "<VARIABLE>": { "label": "…" } }`)) for (const [n, a] of Object.entries(p.asks)) { if (!object(a, `${at}.asks.${n}`, `{ "label": "…" }`)) continue; keys(a, "asked", `${at}.asks.${n}`); text(a.label, `${at}.asks.${n}.label`, true); text(a.hint, `${at}.asks.${n}.hint`); bool(a.secret, `${at}.asks.${n}.secret`); bool(a.optional, `${at}.asks.${n}.optional`); }
  });
  const servers = new Set(), plugins = {};
  for (const f of folders) {
    const at = `plugins/${f}`;
    id(f, at);
    const r = readPluginFolder(join(dir, "plugins", f));
    if (!r.ok) { for (const p of r.problems) say("plugin", at, p.en); continue; }
    const v = judgePlugin(r.plugin, { verified: trustPrograms, pins: added[f]?.versions, asks: added[f]?.asks && Object.fromEntries(Object.entries(added[f].asks).map(([n, a]) => [n, { ...a, label: bilingual(a.label), ...(a.hint ? { hint: bilingual(a.hint) } : {}) }])) });
    for (const x of v.refused) say("plugin-refused", at, x.en);
    for (const p of v.pins) say("plugin", `plugins.${f}.versions`, `the plugin leaves the version of ${p.name} open: write "${p.registry}:${p.name}" with an exact version`);
    for (const l of r.left) warn("plugin-left", at, l.msg.en);
    for (const s of r.plugin.servers ?? []) servers.add(s.id);
    plugins[f] = { plugin: r.plugin, verdict: v };
  }

  // ---- agents
  if (c.agent !== undefined && c.agents !== undefined) say("agent", "agents", "agent for one, agents for two or more, not both");
  const agents = {}, texts = {};
  const one = (key, a, at) => {
    const files = a.instructions === undefined ? [] : [a.instructions].flat();
    if (!files.length) say("agent", `${at}.instructions`, "the file of its instructions, such as AGENTS.md");
    texts[key] = files.map(p => { const s = file(p, `${at}.instructions`); if (s !== undefined) marks(s, p); return s ?? ""; });
    text(a.displayName, `${at}.displayName`); text(a.description, `${at}.description`);
    if (a.plugins !== undefined && !(Array.isArray(a.plugins) && a.plugins.every(p => folders.includes(p)))) say("agent", `${at}.plugins`, `a list among the folders of plugins/ (${folders.join(", ") || "none"})`);
    for (const k of ["tools", "deny"]) if (a[k] !== undefined) {
      if (!Array.isArray(a[k])) { say("tool", `${at}.${k}`, "a list of tools"); continue; }
      for (const t of a[k]) {
        if (MCP.test(t)) { if (!servers.has(t.split(".")[1])) say("tool", `${at}.${k}`, `${t}: no plugin of this chart has a server ${t.split(".")[1]}`); }
        else if (!TOOLS.includes(t)) say("tool", `${at}.${k}`, `${String(t)} is not a tool: ${TOOLS.join(", ")}, or mcp.<server>.<tool>`);
      }
    }
    const model = a.model ?? "model", channel = a.channel === false ? undefined : a.channel ?? (needs.channel ? "channel" : undefined);
    if (needKind(String(model)) !== "model" || (model !== "model" && !needs[model])) say("agent", `${at}.model`, `${String(model)} is not a need of kind model of this chart`);
    if (channel !== undefined && (needKind(String(channel)) !== "channel" || !needs[channel])) say("agent", `${at}.channel`, `${String(channel)} is not a need of kind channel of this chart`);
    needs[model] ??= {};
    const deny = [a.deny ?? []].flat(), tools = [...new Set(["fs.read", ...(channel ? ["channel.send"] : []), ...[a.tools ?? []].flat()])].filter(t => !deny.includes(t));
    if (!channel && [a.tools ?? []].flat().includes("channel.send")) say("tool", `${at}.tools`, `channel.send needs a channel: add "needs": { "channel": {} }`);
    if (tools.includes("agent.send") && !(isObj(c.agents) && Object.keys(c.agents).length > 1)) say("tool", `${at}.tools`, "agent.send needs another agent in this chart");
    agents[key] = { ...a, plugins: a.plugins ?? folders, tools, deny, model, channel };
  };
  if (c.agent !== undefined && object(c.agent, "agent", `{ "instructions": "AGENTS.md" }`)) { keys(c.agent, "agent", "agent"); one(c.name, c.agent, "agent"); }
  if (c.agents !== undefined) {
    table(c.agents, "agents", "agent", (k, a, at) => { if (k === "main") say("agent", at, "main is the main agent of the host: choose another id"); one(k, a, at); });
    if (isObj(c.agents) && Object.keys(c.agents).length < 2) say("agent", "agents", "two agents or more; for one, write agent");
  }
  const owns = Object.keys(agents);
  if (owns.length) for (const f of folders) if (!owns.some(k => agents[k].plugins.includes(f))) say("plugin", `plugins/${f}`, `no agent uses it: add ${f} to the plugins of one`);

  // ---- automations
  table(c.automations, "automations", "automation", (k, a, at) => {
    text(a.title, `${at}.title`); when(a.when, `${at}.when`);
    const who = a.agent ?? (c.agents ? undefined : owns[0] ?? "main");
    if (who === undefined || (who !== "main" && !owns.includes(who))) say("automation", `${at}.agent`, `one of ${[...owns, "main"].join(", ")}`);
    const s = a.schedule, form = isObj(s) ? Object.keys(s).filter(x => x !== "timezone") : [];
    if (form.length !== 1 || !["daily", "every", "cron"].includes(form[0]) || (isObj(s) && "timezone" in s && form[0] !== "cron")) say("schedule", `${at}.schedule`, `{ "daily": "09:00" }, { "every": "6h" } or { "cron": "0 8 * * 1-5" }`);
    else if (form[0] === "daily") { if (typeof s.daily === "string" && s.daily.startsWith("$")) answer(s.daily, "time", `${at}.schedule.daily`); else if (!TIME.test(s.daily)) say("schedule", `${at}.schedule.daily`, `HH:MM on 24 hours, or "$<question>"`); }
    else if (form[0] === "every") { if (!SPAN.test(s.every) || minutesOf(s.every) < 5) say("schedule", `${at}.schedule.every`, "5m or more: a number, then m, h or d"); }
    else {
      if (!cronFields(s.cron)) say("schedule", `${at}.schedule.cron`, "a cron line of five fields, in numbers");
      if (s.timezone !== undefined) try { new Intl.DateTimeFormat("en", { timeZone: s.timezone }); } catch { say("schedule", `${at}.schedule.timezone`, `${s.timezone} is not a time zone (Europe/Paris)`); }
    }
    const p = isObj(a.prompt) && Object.keys(a.prompt).length === 1 && "file" in a.prompt ? file(a.prompt.file, `${at}.prompt.file`) : a.prompt;
    if (typeof p === "string" && p.trim()) { marks(p, `${at}.prompt`); texts[`automations/${k}`] = p; if (p.length > 16000) say("automation", `${at}.prompt`, "16,000 characters at most"); }
    else if (!(isObj(a.prompt) && "file" in a.prompt && p === undefined)) say("automation", `${at}.prompt`, `what to do: a text, or { "file": "…" }`);
  });

  // ---- checks
  const autos = isObj(c.automations) ? c.automations : {};
  table(c.checks, "checks", "check", (k, x, at) => {
    text(x.title, `${at}.title`, true); when(x.when, `${at}.when`);
    if (["automation", "file", "url"].filter(f => x[f] !== undefined).length !== 1) say("check", at, "exactly one of automation, file or url");
    for (const f of ["automation", "run"]) if (x[f] !== undefined && !Object.hasOwn(autos, x[f])) say("check", `${at}.${f}`, `${String(x[f])} is not an automation of this chart`);
    if ((x.automation !== undefined) !== (x.late !== undefined) || (x.late !== undefined && !SPAN.test(x.late))) say("check", `${at}.late`, `a duration such as "3h", with automation and only with it`);
    if (x.file !== undefined && !(typeof x.file === "string" && x.file.startsWith("~/") && !x.file.split("/").includes(".."))) say("check", `${at}.file`, "a path that starts with ~/");
    if (x.url !== undefined && !/^http:\/\/127\.0\.0\.1:\d{2,5}(\/|$)/.test(x.url)) say("check", `${at}.url`, "http://127.0.0.1:<port>/…");
  });

  // ---- extensions
  if (c.extensions !== undefined && object(c.extensions, "extensions", `{ "<name>": { … } }`)) for (const [k, v] of Object.entries(c.extensions)) { if (!EXTENSION.test(k)) say("extension", `extensions.${k}`, "a domain written backwards: com.example.name"); object(v, `extensions.${k}`, "an object"); }
  if (c.requires !== undefined && !(Array.isArray(c.requires) && c.requires.every(k => EXTENSION.test(k)))) say("extension", "requires", "a list of names of extensions");
  if (!owns.length && !folders.length && !Object.keys(autos).length) say("empty", "", "a chart holds a plugin, an agent or an automation");

  // ---- sizes
  let total = 0;
  const walk = d => { for (const n of readdirSync(d)) { const p = join(d, n), s = lstatSync(p); if (s.isDirectory()) walk(p); else { total += s.size; if (/\.(json|md|txt)$/.test(n) && s.size > 256 * 1024) say("size", p.slice(dir.length + 1), "256 KB at most"); } } };
  walk(dir);
  if (total > 20 * 1024 * 1024) say("size", "", "20 MB at most");
  return end({ chart: c, agents, plugins, needs, questions, texts });
}

/** A text of the core, as today's engine wants it: English and French. */
export function bilingual(t) {
  if (typeof t === "string") return { en: t, fr: t };
  const en = t.en ?? Object.values(t)[0];
  return { ...t, en, fr: t.fr ?? en };
}
