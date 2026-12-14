// The input of the verb `agent.render` (docs/standards/alta-runtime-0.1.md §3, `RenderInput`): everything a runtime
// needs to give one agent of an installed chart, resolved here from the chart and its release, so an adapter never
// reads Alta's files and can run in another process.
//
//   renderInput({ chart, agent }) → RenderInput | { error }
//   automationOwner(key)          → { chart, agent, owner } of the one installed chart whose automation has that key,
//                                   or {}: the input of automation.set
//   ownerLabel(release)           → the owner label of an installed chart's objects: { chart, revision }
//   chartOwner(chart)             → the owner label of an installed chart, or undefined (not installed): what a skill
//                                   install a chart's part runs carries (agent.render with `skills` only)
//
//   chart, agent     as asked
//   owner            the owner label the adapter writes on the agent and its automations (alta-runtime §3.2): the
//                    chart's id and the release's revision; only the server gives it, never a chart
//   name             the agent's name (Text), when the chart gives one
//   files            its text files, `{{name}}` marks replaced by the release's render values (read when the revision
//                    was recorded, server/lib/render-values.mjs) and `home`; an engine mark the machine did not know is
//                    left as it is (alta-chart §9, "Render marks"), paths relative to its workspace, in the chart's order
//   model            the model its entry resolves to (RFC 0028 §5): `{ id }`; a `$value` of the release; `need:<id>`:
//                    the need's pinned `model`, else the model of the need's tier (`strong` by default) of the provider
//                    the release binds it to (`bindings`), `ollama/<the model of the machine>` for `local`; absent: the
//                    runtime's default (a need not bound, `none`, or `{ decision }`)
//   tools            its permissions.tools as Alta tools { allow, deny }; absent when the chart gives none
//   exec             its permissions.exec: allowlist → { mode: "allowlist", programs }, deny → { mode: "allowlist",
//                    programs: [] }
//   skills           the chart's own skills its entry lists (`agents[].skills`, alta-chart §9): { id: slug, dir }, `dir`
//                    the absolute folder of the skill in the installed chart; absent when it lists none
//   automations      the chart's automations this agent runs that the game creates: { key, title, when, text,
//                    optional }; `when` is { cron, tz? } (cron as written, `tz: owner` the owner's zone; daily HH:MM
//                    becomes a cron in the owner's zone) or { every }; `text` the message file, rendered, trimmed, at
//                    most 4000 characters. One with no schedule (started by a runtime's own block, §7), a daily time
//                    that is not HH:MM, or no message file is left out.
//
// Read only. Never a secret: the release keeps none.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { HOME } from "../lib/paths.mjs";
import { CHART_ID, inside, installedChart, STATE } from "../lib/charts.mjs";
import { agentTexts, RENDER } from "../lib/agent-texts.mjs";
import { core } from "../lib/core.mjs";
import { localModel } from "../lib/local-model.mjs";

const N = await core("charts/needs.ts");

/**
 * The model an agent entry asks for (RFC 0028 §5), from the release's values and bindings and the chart's needs; null
 * leaves the runtime's default. `local` is the model of this machine (`local`, a function, for tests).
 */
export function modelOf(entry, values = {}, { bindings = {}, needs = {}, local = localModel } = {}) {
  const need = N.needRefOf(entry?.model);
  if (need !== undefined) {
    const decl = needs?.[need] && typeof needs[need] === "object" ? needs[need] : {};   // a need written `true`: no pin, no tier
    if (typeof decl.model === "string" && decl.model) return decl.model;
    const p = bindings?.[need];
    if (typeof p !== "string" || !p || p === "none") return null;
    if (p === "local") return `ollama/${local()}`;
    return N.tierModel(p, decl) ?? null;
  }
  const m = entry?.model && typeof entry.model === "object" ? entry.model : {};
  if (typeof m.id === "string") return m.id;
  if (typeof m.from === "string" && m.from.startsWith("$")) { const v = values[m.from.slice(1)]; return typeof v === "string" && v ? v : null; }
  return null;
}

/** When an automation runs, or null when the game does not create its schedule. */
function whenOf(au, release) {
  const v = release.values ?? {};
  const val = x => (typeof x === "string" && x.startsWith("$") ? v[x.slice(1)] : x);
  const zone = release.render?.timezone;
  const s = au.schedule ?? {};
  if (typeof s.cron === "string") {
    const tz = s.tz === "owner" ? zone : s.tz;
    return { cron: s.cron, ...(typeof tz === "string" && tz ? { tz } : {}) };
  }
  if (s.daily !== undefined) {
    const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(val(s.daily)));
    if (!m) return null;
    return { cron: `${Number(m[2])} ${Number(m[1])} * * *`, ...(typeof zone === "string" && zone ? { tz: zone } : {}) };
  }
  if (typeof s.every === "string") return { every: s.every };
  return null;
}

/** The message of an automation, rendered, or null when its file is not there. */
function textOf(folder, au, render) {
  const file = inside(folder, au.message);
  if (!file || !existsSync(file)) return null;
  return readFileSync(file, "utf8").replace(RENDER, (m, n) => (typeof render[n] === "string" ? render[n] : m)).trim().slice(0, 4000);
}

function execOf(exec) {
  if (!exec || typeof exec !== "object") return null;
  if (exec.mode === "allowlist") return { mode: "allowlist", programs: (exec.allow ?? []).map(b => b?.bin).filter(b => typeof b === "string") };
  if (exec.mode === "deny") return { mode: "allowlist", programs: [] };
  return null;
}

/** The owner label of an installed chart's objects (alta-runtime §3.2): its id and the release's current revision. */
export const ownerLabel = release => ({ chart: release.chart, revision: Number.isInteger(release.revision) && release.revision >= 1 ? release.revision : 1 });

/** The owner label of an installed chart (alta-runtime §3.2), or undefined when it is not installed. */
export function chartOwner(chart) {
  if (typeof chart !== "string" || !CHART_ID.test(chart)) return undefined;
  const c = installedChart(chart);
  return c ? ownerLabel({ ...c.release, chart }) : undefined;
}

/** RenderInput for one agent of an installed chart, or { error } (no chart named, not installed, no such agent). */
export function renderInput({ chart, agent } = {}) {
  if (!chart) return { error: "no chart named" };
  const c = installedChart(chart);
  if (!c) return { error: `the chart ${chart} is not installed` };
  const entry = (c.chart.agents ?? []).find(x => x?.id === agent);
  if (!entry) return { error: `the chart ${chart} has no agent ${agent}` };
  const render = { home: HOME, ...(c.release.render ?? {}) };
  const { files } = agentTexts(c.folder, entry, render);
  const model = modelOf(entry, c.release.values, { bindings: c.release.bindings ?? {}, needs: N.needsOf(c.raw ?? c.chart) });
  const tools = entry.permissions?.tools;
  const exec = execOf(entry.permissions?.exec);
  const skills = [];
  for (const slug of Array.isArray(entry.skills) ? entry.skills : []) {
    const decl = (c.chart.skills ?? []).find(x => x?.slug === slug && typeof x?.path === "string");
    const dir = decl ? inside(c.folder, decl.path) : null;
    if (dir && existsSync(join(dir, "SKILL.md"))) skills.push({ id: slug, dir });
  }
  const automations = [];
  for (const au of (c.chart.automations ?? []).filter(x => x?.agent === agent)) {
    const when = whenOf(au, c.release);
    const text = when ? textOf(c.folder, au, render) : null;
    if (!when || text === null) continue;
    automations.push({ key: au.key, ...(au.title ? { title: au.title } : {}), when, text, optional: au.optional === true });
  }
  return {
    chart, agent, owner: ownerLabel({ ...c.release, chart }),
    ...(entry.name ? { name: entry.name } : {}),
    files: Object.entries(files).map(([path, text]) => ({ path, text })),
    ...(model ? { model } : {}),
    ...(tools ? { tools: { allow: tools.allow ?? [], deny: tools.deny ?? [] } } : {}),
    ...(exec ? { exec } : {}),
    ...(skills.length ? { skills } : {}),
    ...(automations.length ? { automations } : {}),
  };
}

/**
 * The installed chart and agent of an automation, by its key (automation.set names them, §3): { chart, agent } when
 * exactly one installed chart declares it, else {} (an automation of the runtime that no chart declares).
 */
export function automationOwner(key) {
  if (typeof key !== "string" || !key) return {};
  let ids = [];
  try { ids = readdirSync(join(STATE(), "charts")).filter(id => CHART_ID.test(id)).sort(); } catch { return {}; }
  const hits = [];
  for (const id of ids) {
    const c = installedChart(id);
    for (const au of c?.chart?.automations ?? []) if (au?.key === key && typeof au.agent === "string") hits.push({ chart: id, agent: au.agent, owner: ownerLabel({ ...c.release, chart: id }) });
  }
  return hits.length === 1 ? hits[0] : {};
}
