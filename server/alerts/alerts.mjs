// The owner's alert modes at work (docs/standards/alta-alerts-0.1.md, RFC 0095). Agents always write; this says what rings.
//
//   alertSender(source)   the owner's alert channel for a message of the engine: with a sound when it alerts now, else
//                         without one and written in the log
//   createAlerts(deps)    `round()`, every few seconds and at each round of the guard job when no server runs:
//                           1. the days ahead go to the runtime (`alerts.set`) and to the engine's own sender (plan.json);
//                           2. what left the runtime without a sound (`alerts`) goes to the log;
//                           3. each new message is decided: by the exact rules, else by the runtime's model, asked with no
//                              tool and no conversation (`judge`); what must alert goes to the alert channel, with a sound;
//                           4. at an hour of brief, what waited goes there too, in one message.
//   view(now)             what a page and `alta alerts` show
//
// Without an alert channel nothing could ring later: the plan is then empty, so every message alerts where it is written.
// Nothing here throws out of `round`. No message, rule or word of the owner goes to a log, an event or the journal.

import { randomBytes } from "node:crypto";
import { core } from "../lib/core.mjs";
import { readAlert } from "../lib/alert.mjs";
import { HOME } from "../lib/paths.mjs";
import { whoOn } from "../lib/paired.mjs";
import { channelSender, ownerLang, ownerZone } from "../charts/tell.mjs";
import { readJson, writePrivate } from "../decisions/store.mjs";
import { change, heardPath, M, messages, note, planPath, readAlerts, trim, writeAlerts } from "./store.mjs";

const W = await core("alerts/words.ts");
export { M, W, readAlerts, writeAlerts };

export const PLAN = "alta.alert-plan/0.1";
const PLAN_DAYS = 7, DAY_MS = 86_400_000;
/** A judgment tried this many times without an answer is a doubt; an alert that could not leave is tried again this long. */
const TRIES = 3, JUDGE_MS = 60_000, RETRY_MS = 60_000, GIVE_UP_MS = 6 * 3600_000;
const CHANNELS = ["telegram", "discord"], MAX_PAGES = 20;

const zone = () => ownerZone() ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
const lang = () => (ownerLang() === "fr" ? "fr" : "en");
const canRing = home => { const a = readAlert(home); return a.channel !== null && !a.problem; };

/**
 * The owner's alert channel for a message of the engine, as `channelSender` gives it (null: nothing can leave). `from`: the
 * names a rule can give.
 * @param {string} source
 * @param {{ send?: any, from?: string[], home?: string, now?: () => number }} [o]
 */
export function alertSender(source, { send = channelSender(), from = [], home = HOME, now = Date.now } = {}) {
  if (!send) return null;
  return text => {
    const at = now(), d = M.decide(readAlerts(home).file, { source, from, text }, at, zone());
    const r = send(text, { quiet: d.alert !== "now" });
    if (r?.ok && d.alert !== "now") note({ at: new Date(at).toISOString(), source, from, text, alert: "new" }, home);
    return r;
  };
}

/** The days ahead, from the start of the owner's day, so that it changes once a day and when the modes do. */
export function planOf(file, now, { tz = zone(), home = HOME } = {}) {
  const from = M.instantOf(M.localAt(now, tz).day, 0, tz);
  const owner = Object.fromEntries(CHANNELS.map(c => [c, whoOn(c, home)]).filter(([, w]) => w));
  return { segments: canRing(home) ? M.planAhead(file, from, PLAN_DAYS, tz) : [], owner };
}

/** A message as the words need it. */
const said = m => ({ source: m.source, name: (m.from ?? []).find(f => f !== m.agent) ?? m.agent, text: m.text, at: m.at, first: m.first === true });
const waits = m => m.alert === "brief" && !m.briefed;

/**
 * @param {{
 *   runtime: { machine: () => string | null, answers: (id: string, verb: string) => boolean, call: (id: string, verb: string, input: object) => any },
 *   send: () => null | ((text: string, o?: { quiet?: boolean }) => any), home?: string, now?: () => number, tz?: () => string, lang?: () => "en" | "fr",
 * }} deps
 */
export function createAlerts({ runtime, send, home = HOME, now = Date.now, tz = zone, lang: language = lang }) {
  let given = "", turn = null, judging = null;
  const tries = new Map(), later = new Map();   // message id → judgments without an answer; when what could not leave is tried again
  const can = verb => { const id = runtime.machine(); return id && runtime.answers(id, verb) ? id : null; };
  const file = () => readAlerts(home, language()).file;

  async function plan() {
    const p = planOf(file(), now(), { tz: tz(), home }), id = can("alerts.set"), key = JSON.stringify([id, p]);
    if (key === given) return;
    writePrivate(planPath(home), { schema: PLAN, ...p });
    if (!id || !(await runtime.call(id, "alerts.set", { plan: p }))?.error) given = key;
  }

  async function hear() {
    const id = can("alerts");
    if (!id) return;
    const heard = readJson(heardPath(home), {}) ?? {};
    let seq = Number.isSafeInteger(heard[id]) ? heard[id] : 0;
    for (let page = 0; page < MAX_PAGES; page++) {
      const r = await runtime.call(id, "alerts", { after: seq });
      if (!Array.isArray(r?.quiet) || !Number.isSafeInteger(r.last) || r.last <= seq) return;
      for (const q of r.quiet) if (M.SOURCES.includes(q.source)) note({ at: q.at, source: q.source, from: q.from ?? [], ...(q.agent ? { agent: q.agent } : {}), ...(q.channel ? { channel: q.channel } : {}), text: String(q.text ?? "").slice(0, W.MAX_JUDGED), alert: "new" }, home);
      writePrivate(heardPath(home), { ...heard, [id]: seq = r.last });
    }
  }

  /** The runtime's model on the owner's words: "yes", "no", or undefined when it gave neither. */
  async function judged(words, m) {
    const id = can("judge");
    if (!id) return { ok: true };
    const r = await runtime.call(id, "judge", { text: W.judgeText(words, said(m), M.nextBrief(file(), now(), tz()), `==${randomBytes(6).toString("hex")}==`), timeoutMs: JUDGE_MS });
    return typeof r?.reply === "string" ? { ok: true, verdict: W.verdictOf(r.reply) } : { ok: false };
  }

  async function settle(m) {
    const f = file(), at = Date.parse(m.at);
    let d = M.decide(f, m, at, tz());
    if (d.alert === "judge") {
      const words = f.modes.find(x => x.id === d.mode)?.interrupt?.words ?? "";
      const j = await judged(words, m), n = (tries.get(m.id) ?? 0) + 1;
      if (!j.ok && n < TRIES) { tries.set(m.id, n); later.set(m.id, now() + RETRY_MS); return; }
      d = M.settle(d, j.verdict);
    }
    tries.delete(m.id);
    later.delete(m.id);
    change(m.id, { alert: d.alert, why: d.why, mode: d.mode, ...(d.rule ? { rule: d.rule } : {}), ...(d.first ? { first: true } : {}) }, home);
  }
  /** The judgments, one at a time, behind the rounds: a slow answer never holds the plan or a brief. */
  async function judgeAll() {
    for (const m of messages(home)) if (m.alert === "new" && now() >= (later.get(m.id) ?? 0)) await settle(m);
  }

  function ring() {
    const to = send();
    for (const m of messages(home)) {
      if (m.alert !== "now" || m.rang || now() - Date.parse(m.at) > GIVE_UP_MS || now() < (later.get(m.id) ?? 0)) continue;
      const r = to ? to(W.alertText(said(m), language())) : null;
      if (r?.ok) change(m.id, { rang: new Date(now()).toISOString() }, home);
      else later.set(m.id, now() + RETRY_MS);
    }
  }

  /** The brief of what waited, when its hour has come, or now when the owner asks: `{ count, sent }`. */
  function brief(asked = false) {
    const items = messages(home).filter(waits);
    if (!items.length || (!asked && (now() < (later.get("brief") ?? 0) || !M.briefDue(file(), Date.parse(items[0].at), now(), tz())))) return { count: items.length, sent: false };
    const r = send()?.(W.briefText(items.map(said), language(), tz()));
    if (!r?.ok) { later.set("brief", now() + RETRY_MS); return { count: items.length, sent: false }; }
    const at = new Date(now()).toISOString();
    for (const m of items) change(m.id, { briefed: at }, home);
    return { count: items.length, sent: true };
  }

  async function once() {
    await plan();
    await hear();
    judging ??= judgeAll().catch(() => {}).finally(() => { judging = null; });
    ring();
    brief();
    trim(now(), home);
  }
  /** One round; two calls at once share it. */
  const round = () => (turn ??= once().catch(e => ({ error: String(e?.message ?? e) })).finally(() => { turn = null; }));
  /** The judgments under way, then what they decided: for a process that ends (the guard job) and the tests. */
  const settled = async () => { await round(); await judging; ring(); };
  return { round, settled, brief };
}

/** What a page shows: the modes, the one of now, the next brief, and the messages since the last brief. */
export function view(now = Date.now(), { home = HOME, tz = zone(), lang: l = lang() } = {}) {
  const alert = readAlert(home);
  return viewOf({ ...readAlerts(home, l), messages: messages(home), channel: alert.problem ? null : alert.channel, now, tz, lang: l });
}
/** The same, from what was read. `at`: the time it is of. */
export function viewOf({ file, own, problems, messages: all, channel, now, tz, lang: l }) {
  const mode = M.modeAt(file, now, tz), last = all.reduce((b, m) => (m.briefed && m.briefed > b ? m.briefed : b), "");
  // Since the last brief, and at least the owner's day: what was read this morning is still there to be corrected.
  const from = Math.min(last ? Date.parse(last) : now, M.instantOf(M.localAt(now, tz).day, 0, tz));
  const hold = M.planAhead(file, now, 8, tz)[0], next = M.nextBrief(file, now, tz);
  return {
    at: new Date(now).toISOString(), tz, file, own, problems,
    now: { mode: mode.id, title: mode.title, all: mode.interrupt === "all", ...(hold && Date.parse(hold.to) - now < 8 * DAY_MS ? { until: hold.to } : {}), chosen: !!file.now && (!file.now.until || now < Date.parse(file.now.until)) },
    ...(next ? { nextBrief: next } : {}), ...(last ? { lastBrief: last } : {}),
    channel,
    waiting: all.filter(waits).length,
    messages: all.filter(m => waits(m) || Date.parse(m.at) >= from).reverse().slice(0, 200).map(m => ({
      id: m.id, at: m.at, source: m.source, who: W.whoSaid(said(m), l), title: W.titleOf(m.text), alert: m.alert, ...(m.channel ? { channel: m.channel } : {}),
      ...(m.why ? { why: m.why } : {}), ...(m.rule ? { rule: m.rule } : {}), ...(m.mode ? { mode: m.mode } : {}), ...(m.briefed ? { briefed: m.briefed } : {}),
    })),
  };
}

/** Chooses a mode by hand (`until`: an ISO time; absent: until changed; `mode` null: back to the week). Problems when it cannot. */
export function choose({ mode, until }, home = HOME) {
  const { file, problems } = readAlerts(home, lang());
  if (problems.length) return problems;
  const { now: _now, ...rest } = file;
  return writeAlerts(mode === null ? rest : { ...rest, now: { mode, ...(until !== undefined ? { until } : {}) } }, home);
}
/** A message judged wrong: from now on, its sender always alerts, or never does, in the mode that decided it. */
export function correct({ id, alert }, home = HOME) {
  const m = messages(home).find(x => x.id === id), { file, problems } = readAlerts(home, lang());
  if (problems.length) return problems;
  const mode = file.modes.find(x => x.id === m?.mode);
  if (!m || !mode || typeof alert !== "boolean") return ["{ id, alert }: a message of the list, true or false"];
  const c = typeof mode.interrupt === "object" ? mode.interrupt : null, name = said(m).name;
  if (mode.interrupt === "all") return [`${mode.id}: everything alerts in this mode`];
  const rule = { source: m.source, ...(name ? { from: name } : {}) }, same = r => JSON.stringify(r) === JSON.stringify(rule);
  const [to, off] = alert ? ["always", "never"] : ["never", "always"];
  const next = { ...(c ?? {}), [to]: [...(c?.[to] ?? []).filter(r => !same(r)), rule], [off]: (c?.[off] ?? []).filter(r => !same(r)) };
  if (!alert && !next.words && !next.always.length) return [`${mode.id}: nothing interrupts in this mode already`];
  return writeAlerts({ ...file, modes: file.modes.map(x => (x === mode ? { ...mode, interrupt: next } : x)) }, home);
}

export const EVERY_MS = 3000;
let mine = null;
/** The alerts of this machine, over the real dispatcher and the owner's alert channel. */
export async function machineAlerts() {
  if (mine) return mine;
  const R = await import("../runtimes/index.mjs");
  return mine ??= createAlerts({
    runtime: { machine: () => R.runtimeOnMachine(), answers: (id, v) => R.answers(id, v, "apply"), call: (id, v, input) => R.call(id, v, input, "apply") },
    send: channelSender,
  });
}
