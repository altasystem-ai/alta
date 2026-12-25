// A chart of the short format, turned into what today's engine installs (alta.chart/0.1). It is the proof that the short
// format loses nothing the engine needs: every step, order, proof and repair below is worked out, none is asked of the author.
// A prototype: an engine that adopts the format reads it directly, and this file goes away.

import { cpSync, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { core } from "../../../server/lib/core.mjs";
import { bilingual, choiceOf, cronGap, MARKS, minutesOf, needKind, TOOLS } from "./reader.mjs";

const { EXECUTORS } = await core("runs/executors.ts");
const { repairKind } = await core("charts/repairs.ts");
const { localityFloor } = await core("charts/external.ts");
const { withPlugins } = await core("plugins/expand.ts");

export const ENGINE = "ai.altasystem.engine", OUTPUT = "ai.altasystem.output", STORE = "ai.altasystem.store";
/** The extensions this host knows: the pages of ../extensions/ that the engine can already apply. */
export const KNOWN = [ENGINE, OUTPUT, STORE];
const KIND = { model: "mind", channel: "channel" };
/** What the fields of the engine extension may add, under the names today's format gives them. */
const LISTS = ["signins", "services", "uses", "models", "events", "flows", "parts", "repairs", "groups"];
const OBJECTS = ["hooks", "external", "resources", "package", "space", "knowledge"];
const PLAIN = ["kind", "locality", "requires", "support"];
const SHOP = ["price", "why", "categories", "previews", "privacy", "changes"];

/** What the core allows and today's engine cannot do: said before anything is written, never done halfway. */
export const beyond = read => Object.entries(read.agents).filter(([, a]) => a.tools.some(t => t.startsWith("mcp.") && !t.endsWith(".*"))).map(([id]) => `${id}: today's engine gives every tool of a server and cannot keep to the ones named in tools; name the others in deny`);

/** The need of today's engine for a need of the core: `channel-alerts` → `channel-alerts`, `model` → `mind`. */
const needId = id => (needKind(id) === "model" ? id.replace(/^model/, "mind") : id);
const whenOf = w => { const [[value, is]] = Object.entries(w); return { value, is: [is].flat() }; };
const cond = w => (w ? { when: whenOf(w) } : {});

const gapOf = s => (s.daily ? 1440 : s.every ? minutesOf(s.every) : cronGap(s.cron));
/** Today's engine only knows "ran in the last N hours": the longest wait between two runs, plus how late one may be. */
export const windowOf = (s, late) => Math.max(1, Math.ceil((gapOf(s) + (late ? minutesOf(late) : Math.min(120, gapOf(s)))) / 60));

/** Answers given at install, checked, with the defaults for the others: `{ answers, missing }`. */
export function takeAnswers(questions, given = {}) {
  const answers = {}, missing = [];
  const asked = q => !q.when || [Object.values(q.when)[0]].flat().includes(answers[Object.keys(q.when)[0]]);
  // The questions always asked first: the others depend on them.
  for (const [k, q] of Object.entries(questions).sort((a, b) => !!a[1].when - !!b[1].when)) {
    const raw = given[k];
    let v = q.default;
    if (raw !== undefined) v = q.type === "boolean" ? { true: true, false: false }[String(raw)] : q.type === "number" ? Number(raw) : String(raw);
    const bad = v !== undefined && ((q.type === "number" && !Number.isFinite(v)) || (q.type === "choice" && !Object.hasOwn(q.choices, v)) || (q.type === "time" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)));
    if (bad || (raw !== undefined && v === undefined)) missing.push(`${k}: ${raw} is not of type ${q.type}`);
    else if (v !== undefined) answers[k] = v;
    else if (!q.optional && asked(q)) missing.push(`${k}: ${typeof q.ask === "string" ? q.ask : q.ask.en ?? Object.values(q.ask)[0]}`);
  }
  for (const k of Object.keys(given)) if (!Object.hasOwn(questions, k)) missing.push(`${k} is not a question of this chart`);
  return { answers, missing };
}

/** The marks of a text, replaced: the answers here, the owner's own by the engine. */
function render(text, read, answers, language = "en") {
  return text.replace(/\{\{\s*([^{}]*?)\s*\}\}/g, (_, m) => {
    if (MARKS.includes(m)) return m === "owner" ? "{{owner_display}}" : `{{${m}}}`;
    const id = m.slice("answers.".length), v = answers[id], q = read.questions[id];
    if (v === undefined) return "";
    return q.type === "choice" ? bilingual(choiceOf(q.choices[v]).label)[language] ?? String(v) : q.type === "boolean" ? (v ? "yes" : "no") : String(v);
  });
}

/** The choices as today's format writes them: the default is the one recommended; `soon`, announced and not yet there. */
const choicesOf = (q, soon = {}) => [
  ...Object.entries(q.choices).map(([id, c]) => { const { label, hint } = choiceOf(c); return { id, label: bilingual(label), ...(hint ? { hint: bilingual(hint) } : {}), ...(q.default === id ? { recommended: true } : {}) }; }),
  ...Object.entries(soon).map(([id, label]) => ({ id, label: bilingual(label), soon: true })),
];
const rulesOf = ({ soon: _, ...rules } = {}) => rules;

/** `{ chart, files }`: chart.json of today's format, and the texts it names. `answers`: put in the texts. */
export function expand(read, { answers = {}, language } = {}) {
  const c = read.chart, own = c.extensions?.[ENGINE] ?? {}, files = {};
  const shop = c.extensions?.[STORE] ?? {}, output = c.extensions?.[OUTPUT] ?? {};
  // A step of the extension comes before the agents and the automations, or after them when it says `last`.
  const before = (own.parts ?? []).filter(p => !p.last).map(p => p.id);
  const name = bilingual(c.displayName ?? c.name), about = bilingual(c.description);
  const text = t => render(t, read, answers, language);
  const ids = Object.keys(read.agents), plugins = Object.keys(read.plugins);
  const parts = [], ready = [], alive = [], repairs = [];

  const agents = ids.map(id => {
    const a = read.agents[id], more = own.agents?.[id] ?? {};
    files[`agents/${id}/AGENTS.md`] = read.texts[id].map(text).join("\n\n");
    // The tools the list leaves out are refused by name too: a host that reads only one of the two lists is as strict.
    const allow = a.tools.filter(t => !t.startsWith("mcp.")), deny = [...new Set([...TOOLS.filter(t => !a.tools.includes(t)), ...a.deny])];
    const channel = a.channel && `need:${needId(a.channel)}`;
    parts.push({ id: `agent-${id}`.slice(0, 32), do: "agent.create", args: { agent: id }, requires: [...before, `need:${needId(a.model)}`, ...(a.channel && !read.needs[a.channel].optional ? [channel] : [])], undo: "archive", proof: [{ type: "agent", id }] });
    ready.push({ type: "agent", id });
    return {
      id, name: a.displayName ? bilingual(a.displayName) : ids.length === 1 ? name : bilingual(id), summary: a.description ? bilingual(a.description) : about,
      files: ["AGENTS.md"], model: `need:${needId(a.model)}`, ...(channel ? { channel } : {}), ...(a.plugins.length ? { plugins: a.plugins } : {}),
      permissions: { tools: { allow, deny }, ...(channel ? { channels: [channel] } : {}) }, ...more,
    };
  });

  const automations = Object.entries(c.automations ?? {}).map(([k, a]) => {
    const key = k === c.name || k.startsWith(`${c.name}-`) ? k : `${c.name}-${k}`;
    const agent = a.agent ?? ids[0] ?? "main", part = `auto-${k}`.slice(0, 32), s = a.schedule;
    files[`automations/${key}.message.md`] = text(read.texts[`automations/${k}`]);
    parts.push({ id: part, do: "automation.enable", args: { key }, requires: agent === "main" ? before : [`agent-${agent}`.slice(0, 32)], undo: "auto", ...cond(a.when), proof: [{ type: "automation", key, enabled: true }] });
    repairs.push({ id: `again-${k}`.slice(0, 32), kind: "automation.rerun", args: { key } });
    if (!Object.values(c.checks ?? {}).some(x => x.automation === k)) alive.push({ id: `ran-${k}`.slice(0, 32), title: bilingual(a.title ?? { en: `${k} runs on time`, fr: `${k} tourne à l'heure` }), check: { type: "automation", key, ranWithinHours: windowOf(s) }, every: "1h", ...cond(a.when), part, repair: [`again-${k}`.slice(0, 32)] });
    return { key, title: bilingual(a.title ?? k), agent, schedule: s.cron ? { cron: s.cron, tz: s.timezone ?? "owner" } : s, message: `automations/${key}.message.md`, spends: "model", ...cond(a.when), ...(own.automations?.[k] ?? {}) };
  });
  // A chart with no agent is ready when what it always adds is there: its skills on the main agent, its automations.
  if (!ids.length) {
    if (plugins.length && !own.package) ready.push({ type: "agent", id: "main-agent" });
    ready.push(...automations.filter(a => !a.when).map(a => ({ type: "automation", key: a.key, enabled: true })));
  }
  const keyOf = k => automations[Object.keys(c.automations).indexOf(k)].key;
  for (const [k, x] of Object.entries(c.checks ?? {})) {
    const check = x.automation ? { type: "automation", key: keyOf(x.automation), ranWithinHours: windowOf(c.automations[x.automation].schedule, x.late) } : x.file ? { type: "file", path: x.file } : { type: "service", url: x.url };
    const run = x.run ?? x.automation;
    alive.push({ id: k, title: bilingual(x.title), check, every: "1h", ...cond(x.when), ...(run ? { part: `auto-${run}`.slice(0, 32), repair: [`again-${run}`.slice(0, 32)] } : {}) });
  }

  const needs = Object.fromEntries(Object.entries(read.needs).map(([id, n]) => [needId(id), { ...(id in KIND ? {} : { kind: KIND[needKind(id)] }), ...(n.why ? { why: bilingual(n.why) } : {}), ...(n.features ? { features: n.features } : {}), ...(n.strength ? { tier: n.strength } : {}), ...(n.optional ? { optional: true } : {}) }]));
  for (const id of Object.keys(needs)) if (needs[id].kind === undefined || needs[id].kind === "channel") { if (needs[id].optional !== true && id.startsWith("channel")) ready.push({ type: "need", id }); }
  const values = Object.fromEntries(Object.entries(read.questions).map(([k, q]) => [k, { kind: q.type, label: bilingual(q.ask), ...(q.hint ? { hint: bilingual(q.hint) } : {}), ...(q.choices ? { choices: choicesOf(q, own.values?.[k]?.soon) } : {}), ...(answers[k] ?? q.default) !== undefined ? { default: answers[k] ?? q.default } : {}, ...(q.optional ? { required: false } : {}), ...cond(q.when), ...rulesOf(own.values?.[k]) }]));
  const pluginsOut = Object.fromEntries(plugins.map(p => { const d = c.plugins?.[p] ?? {}; return [p, { ...(d.from ? { from: d.from } : {}), ...(d.versions ? { versions: d.versions } : {}), ...(d.asks ? { asks: Object.fromEntries(Object.entries(d.asks).map(([n, a]) => [n, { ...a, label: bilingual(a.label), ...(a.hint ? { hint: bilingual(a.hint) } : {}) }])) } : {}), ...cond(d.when) }]; }));

  const chart = {
    schema: "alta.chart/0.1", id: c.name, version: c.version, kind: ids.length > 1 ? "team" : ids.length ? "agent" : "package", title: name, summary: about,
    author: c.author?.name ?? "unknown", license: c.license ?? "LicenseRef-Unknown", price: "free", origin: "alta", locality: "local-first",
    ...(c.homepage ? { homepage: c.homepage } : {}), ...(c.keywords ? { keywords: c.keywords } : {}),
    support: { platforms: (c.platforms ?? ["macos", "linux"]).map(os => ({ os })), hosted: "ok" }, capabilities: ["install"],
    ...(existsSync(join(read.dir, "assets/icon.png")) ? { icon: "assets/icon.png" } : {}),
    ...Object.fromEntries(PLAIN.filter(k => k in own).map(k => [k, own[k]])),
    ...Object.fromEntries(SHOP.filter(k => k in shop).map(k => [k, shop[k]])),
  };
  const put = (k, v) => { if (v && (Array.isArray(v) ? v.length : Object.keys(v).length)) chart[k] = v; };
  put("needs", { ...needs, ...own.needs }); put("values", values); put("plugins", pluginsOut); put("agents", agents); put("automations", automations);
  for (const k of OBJECTS) put(k, own[k]);
  put("output", output.output); put("personalize", output.personalize);
  for (const k of LISTS) if (k !== "parts" && k !== "repairs") put(k, own[k]);
  chart.parts = [...(own.parts ?? []).filter(p => !p.last), ...parts, ...(own.parts ?? []).filter(p => p.last).map(({ last: _, ...p }) => p)];
  chart.proofs = { ...(own.proofs?.installed ? { installed: own.proofs.installed } : {}), ready: [...ready, ...(own.proofs?.ready ?? [])], ...(alive.length || own.proofs?.alive ? { alive: [...alive, ...(own.proofs?.alive ?? [])] } : {}) };
  const used = new Set(chart.proofs.alive?.flatMap(p => p.repair ?? []));
  put("repairs", [...repairs.filter(r => used.has(r.id)), ...(own.repairs ?? [])]);
  // What the engine makes the author write today, worked out: the server rights its steps need, and whether it goes online.
  const whole = withPlugins(chart, at => ({ ok: true, plugin: read.plugins[at.slice("plugins/".length)].plugin, left: [] }));
  const executors = [...chart.parts.map(p => p.do), ...Object.values(chart.signins ?? {}).map(s => s.use), ...(chart.repairs ?? []).map(r => repairKind(r.kind)?.executor)];
  const rights = executors.map(id => EXECUTORS.find(e => e.id === id)?.cap).filter(Boolean);
  chart.capabilities = [...new Set([...rights, ...(whole.mcp ? ["install"] : [])])];
  if (!own.locality && localityFloor(whole).level === "local" && !(whole.external?.services ?? []).some(x => x.phase.includes("run"))) chart.locality = "local";
  return { chart, files };
}

/** Writes the folder today's engine installs, whole. `out` ends with the name of the chart. */
export function write(read, out, options) {
  const { chart, files } = expand(read, options);
  if (existsSync(out)) { if (!existsSync(join(out, "chart.json"))) throw new Error(`${out} exists and is not a chart: nothing written`); rmSync(out, { recursive: true }); }
  mkdirSync(out, { recursive: true });
  for (const p of ["plugins", "assets"]) if (existsSync(join(read.dir, p))) cpSync(join(read.dir, p), join(out, p), { recursive: true });
  for (const extension of KNOWN.map(k => join(read.dir, k))) if (statSync(extension, { throwIfNoEntry: false })?.isDirectory()) cpSync(extension, out, { recursive: true });
  for (const [p, t] of Object.entries(files)) { mkdirSync(dirname(join(out, p)), { recursive: true }); writeFileSync(join(out, p), t); }
  writeFileSync(join(out, "chart.json"), JSON.stringify(chart, null, 2) + "\n");
  return chart;
}
