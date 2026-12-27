// The automation verbs of OpenClaw (docs/standards/alta-runtime-0.1.md §3.6): what a page reads of its scheduler, and
// the automations an owner makes outside any chart. Commands seen in `openclaw cron --help` of OpenClaw 2026.12.2
// (`openclaw automations` is the same program):
//
//   automation.list     openclaw cron list --all --json                      read only, the Gateway on 127.0.0.1
//   automation.runs     openclaw cron runs <id> --limit <n> --json           read only
//   automation.write    openclaw cron add …  |  openclaw cron edit <id> …    an automation no chart made, or one a chart declares for a project
//   automation.remove   openclaw cron rm <id> --json                         an automation no chart made, or one a chart declares for a project
//
// A job is named by its declaration key when it has one no other job bears, else by its id: the same name `observe`
// gives it. An automation a chart made (it bears an owner label, lib/owners.mjs) is listed, and written or removed here only
// when the input names that same owner (`owner`, RFC 0047: the server, for the chart's own step): its text and its times
// are its chart's. Every argv is constant in shape; nothing goes through a shell.

import { randomBytes } from "node:crypto";
import { oc, ocJson, why } from "./oc.mjs";
import { label, ownerOf, readLabels, unlabel } from "./owners.mjs";

const NAME = /^[A-Za-z0-9][A-Za-z0-9._:@/-]{0,127}$/;
const ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const AGENT = /^[a-z0-9][a-z0-9-]{0,63}$/;
const EVERY = /^([1-9]\d{0,3})(m|h|d)$/;
// A text is an instruction (16000 characters at most), maybe after a project's context: 33000 in all (core MAX_RUNTIME_TEXT).
const MAX_TEXT = 33000, MAX_TITLE = 80, MAX_RUNS = 100;
/** The declaration key of an automation made here (`write` with no key). Any other declared job is somebody's declaration
 *  (a chart's, the engine's install's `alta:<module>:<name>`, a plugin's `memory-core:…`): never the owner's to change. */
const OWN_KEY = /^alta-[0-9a-f]{10}$/;
const fixedKey = declared => !!declared && !OWN_KEY.test(declared);
/** OpenClaw names the session of one run `<the job's session key>:run:<run id>`; its list of sessions knows the job's. */
const sessionOf = key => key.replace(/:run:[^:]+$/, "");

const fail = (error, code = "RuntimeRefused") => ({ error: String(error ?? "").replace(/\s+/g, " ").slice(0, 300) || "the runtime did not answer", code });
const iso = ms => (typeof ms === "number" && Number.isFinite(ms) && ms > 0 ? new Date(ms).toISOString() : undefined);
const STATUS = { ok: "ok", error: "failed", skipped: "skipped" };

async function jobs(signal) {
  const r = await ocJson(["cron", "list", "--all", "--json"], { signal, timeout: 40000 });
  const list = Array.isArray(r.json) ? r.json : Array.isArray(r.json?.jobs) ? r.json.jobs : null;
  return r.ok && list ? list.filter(j => j && typeof j === "object") : null;
}

/** Each job with the key it is named by: its declaration key when no job before it bears it, else its id. */
function keyed(list) {
  const seen = new Set(), out = [];
  for (const j of list) {
    const declared = typeof j.declarationKey === "string" && NAME.test(j.declarationKey) && !seen.has(j.declarationKey) ? j.declarationKey : null;
    const key = declared ?? (typeof j.id === "string" && NAME.test(j.id) && !seen.has(j.id) ? j.id : null);
    if (!key) continue;
    seen.add(key);
    out.push({ key, declared, job: j });
  }
  return out;
}

/** OpenClaw's schedule as a `when` of the standard; undefined for a job something else than the clock starts. */
export function whenOf(s) {
  if (!s || typeof s !== "object") return undefined;
  if (s.kind === "cron" && typeof s.expr === "string") return { cron: s.expr.trim(), ...(typeof s.tz === "string" && s.tz ? { tz: s.tz } : {}) };
  if (s.kind === "every" && Number.isInteger(s.everyMs) && s.everyMs >= 60000) {
    const m = s.everyMs / 60000;
    if (!Number.isInteger(m)) return undefined;
    return { every: m % 1440 === 0 ? `${m / 1440}d` : m % 60 === 0 ? `${m / 60}h` : `${m}m` };
  }
  if (s.kind === "at" && typeof s.at === "string" && Number.isFinite(Date.parse(s.at))) return { at: new Date(s.at).toISOString() };
  return undefined;
}

function shown({ key, declared, job: j }, labels) {
  const agent = [j.agentId, j.effectiveAgentId].find(a => typeof a === "string" && NAME.test(a));
  const owner = declared ? labels.automations[declared] : undefined;
  const s = j.state ?? {}, when = whenOf(j.schedule), at = iso(s.lastRunAtMs), next = iso(s.nextRunAtMs ?? j.nextRunAtMs);
  const state = j.enabled === true ? "on" : j.enabled === false ? "off" : "unknown";
  const title = [j.displayName, j.name].find(t => typeof t === "string" && t.trim());
  const text = j.payload?.kind === "agentTurn" && typeof j.payload.message === "string" ? j.payload.message : undefined;
  const mode = j.delivery?.mode;
  return {
    key, ...(agent ? { agent } : {}), ...(owner ? { owner } : {}), ...(fixedKey(declared) ? { fixed: true } : {}),
    ...(title ? { title: title.replace(/\s+/g, " ").trim().slice(0, MAX_TITLE) } : {}),
    ...(when ? { when } : {}), ...(text ? { text: text.slice(0, MAX_TEXT) } : {}), state,
    ...(next && state === "on" ? { next } : {}),
    ...(at ? { lastRun: { at, status: STATUS[s.lastRunStatus ?? s.lastStatus] ?? "unknown", ...(Number.isFinite(s.lastDurationMs) && s.lastDurationMs >= 0 ? { ms: Math.round(s.lastDurationMs) } : {}) } } : {}),
    ...(Number.isFinite(s.runningAtMs) && s.runningAtMs > 0 ? { running: true } : {}),
    ...(mode === "announce" ? { deliver: true } : mode === "none" ? { deliver: false } : {}),
  };
}

/** `automation.list {}`: every job of OpenClaw's scheduler, from a chart or not. */
export async function list(_input, ctx = {}) {
  const labels = readLabels();
  const all = await jobs(ctx.signal);
  if (!labels || !all) return fail("openclaw cron list did not answer", "RuntimeSilent");
  return { automations: keyed(all).map(k => shown(k, labels)) };
}

async function find(key, signal) {
  if (typeof key !== "string" || !NAME.test(key)) return { error: fail("key: the key of an automation", "BadInput") };
  const all = await jobs(signal);
  if (!all) return { error: fail("openclaw cron list did not answer", "RuntimeSilent") };
  const hit = keyed(all).find(k => k.key === key);
  if (!hit || !ID.test(String(hit.job.id ?? ""))) return { error: fail(`no automation ${key}`, "NoAutomation") };
  return { hit };
}

/** `automation.runs { key, n? }`: the runs OpenClaw kept of one job, the newest first. */
export async function runs(input, ctx = {}) {
  const n = input?.n === undefined ? 20 : input.n;
  if (!Number.isInteger(n) || n < 1 || n > MAX_RUNS) return fail(`n: 1 to ${MAX_RUNS}`, "BadInput");
  const { hit, error } = await find(input?.key, ctx.signal);
  if (error) return error;
  const r = await ocJson(["cron", "runs", hit.job.id, "--limit", String(n), "--json"], { signal: ctx.signal, timeout: 40000 });
  const entries = Array.isArray(r.json?.entries) ? r.json.entries : Array.isArray(r.json) ? r.json : null;
  if (!r.ok || !entries) return fail(why(r, "openclaw cron runs did not answer"), "RuntimeSilent");
  const out = [];
  for (const e of entries) {
    const at = iso(e?.runAtMs) ?? iso(e?.ts);
    if (!at) continue;
    const summary = [e.summary, e.error].find(t => typeof t === "string" && t.trim());
    out.push({
      at, status: STATUS[e.status] ?? "unknown",
      ...(Number.isFinite(e.durationMs) && e.durationMs >= 0 ? { ms: Math.round(e.durationMs) } : {}),
      ...(summary ? { summary: summary.replace(/\s+/g, " ").trim().slice(0, 300) } : {}),
      ...(typeof e.sessionKey === "string" && e.sessionKey && e.sessionKey.length <= 300 ? { session: sessionOf(e.sessionKey) } : {}),
    });
  }
  return { runs: out.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, n) };
}

/** The schedule's arguments of `cron add` and `cron edit`, or null for a `when` OpenClaw is not given. */
export function whenArgs(w) {
  if (!w || typeof w !== "object") return null;
  if (typeof w.cron === "string" && w.cron.trim().split(/\s+/).length === 5 && !w.cron.startsWith("-")) return ["--cron", w.cron.trim(), ...(typeof w.tz === "string" && w.tz ? ["--tz", w.tz] : [])];
  if (typeof w.every === "string" && EVERY.test(w.every)) return ["--every", w.every];
  if (typeof w.at === "string" && Number.isFinite(Date.parse(w.at))) return ["--at", new Date(w.at).toISOString(), "--keep-after-run"];
  return null;
}

/** Whether a job a chart declares is `owner`'s: its label says so, or it bears none (its key is the server's own). */
function heldBy(owner, declared) {
  const l = readLabels()?.automations[declared];
  return !l || (l.chart === owner.chart && l.space === owner.space && l.project === owner.project);
}
const OTHER = "this automation is declared elsewhere";

/**
 * `automation.write { key?, agent, title, when, text, deliver?, owner? }`: makes an automation (no `key`: created on,
 * under a key of the adapter's) or changes one (`key`). One a chart made is refused, unless `owner` is its own label:
 * then `key` is its declaration key, it is made (on) when it is not there, and it bears the label. → `{ key }`.
 */
export async function write(input, ctx = {}) {
  const i = input ?? {};
  const title = typeof i.title === "string" ? i.title.replace(/\s+/g, " ").trim() : "";
  if (!title || title.length > MAX_TITLE || title.startsWith("-")) return fail(`title: 1 to ${MAX_TITLE} characters`, "BadInput");
  if (typeof i.text !== "string" || !i.text.trim() || i.text.length > MAX_TEXT) return fail(`text: 1 to ${MAX_TEXT} characters`, "BadInput");
  if (typeof i.agent !== "string" || !AGENT.test(i.agent)) return fail("agent: the runtime name of an agent", "BadInput");
  const when = whenArgs(i.when);
  if (!when) return fail("when: { cron, tz? }, { every } or { at }", "BadInput");
  const body = ["--name", title, "--agent", i.agent, ...when, "--message", i.text, "--session", "isolated", i.deliver === true ? "--announce" : "--no-deliver", "--json"];
  const owner = i.owner === undefined ? null : ownerOf(i.owner);
  if (i.owner !== undefined && (!owner || typeof i.key !== "string" || !NAME.test(i.key))) return fail("owner: { chart, revision, space?, project? }, with the key it declares", "BadInput");
  if (owner) {
    const { hit, error } = await find(i.key, ctx.signal);
    if (error && error.code !== "NoAutomation") return error;
    if (hit && !heldBy(owner, i.key)) return fail(OTHER, "ChartOwned");
    const r = await oc(hit ? ["cron", "edit", hit.job.id, ...body] : ["cron", "add", "--declaration-key", i.key, ...body], { signal: ctx.signal, timeout: 60000 });
    if (!r.ok) return fail(why(r, `openclaw cron ${hit ? "edit" : "add"} failed`));
    label("automations", i.key, owner);
    return { key: i.key };
  }
  if (i.key === undefined) {
    const key = `alta-${randomBytes(5).toString("hex")}`;
    const r = await oc(["cron", "add", "--declaration-key", key, ...body], { signal: ctx.signal, timeout: 60000 });
    return r.ok ? { key } : fail(why(r, "openclaw cron add failed"));
  }
  const { hit, error } = await find(i.key, ctx.signal);
  if (error) return error;
  if (fixedKey(hit.declared)) return fail("this automation is declared elsewhere: it is changed where it is declared", "ChartOwned");
  const r = await oc(["cron", "edit", hit.job.id, ...body], { signal: ctx.signal, timeout: 60000 });
  return r.ok ? { key: hit.key } : fail(why(r, "openclaw cron edit failed"));
}

/**
 * `automation.remove { key, owner? }`: removes an automation no chart made, or the one the chart of `owner` declares
 * (already gone: done); its past sessions stay in the runtime.
 */
export async function remove(input, ctx = {}) {
  const owner = input?.owner === undefined ? null : ownerOf(input.owner);
  if (input?.owner !== undefined && !owner) return fail("owner: { chart, revision, space?, project? }", "BadInput");
  const { hit, error } = await find(input?.key, ctx.signal);
  if (owner && error?.code === "NoAutomation") { unlabel("automations", input.key); return {}; }
  if (error) return error;
  if (owner ? !heldBy(owner, input.key) : fixedKey(hit.declared)) return fail("this automation is declared elsewhere: it is removed where it is declared", "ChartOwned");
  const r = await oc(["cron", "rm", hit.job.id, "--json"], { signal: ctx.signal, timeout: 40000 });
  if (r.ok && owner) unlabel("automations", input.key);
  return r.ok ? {} : fail(why(r, "openclaw cron rm failed"));
}
