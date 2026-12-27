// The owner's alert modes at work (docs/standards/alta-alerts-0.1.md, RFC 0095). Agents always write; this says what rings.
//
//   alertSender(source)   the owner's alert channel for a message of the engine: with a sound when it alerts now, else
//                         without one and written in the log
//   createAlerts(deps)    `round()`, every few seconds and at each round of the guard job when no server runs:
//                           1. the days ahead go to the runtime (`alerts.set`) and to the engine's own sender (plan.json);
//                           2. what left the runtime without a sound (`alerts`) goes to the log;
//                           3. each new message is decided: by the exact rules, else by the runtime's model, asked with no
//                              tool and no conversation (`judge`); what must alert goes to the alert channel, with a sound;
//                              or first to those the mode names (`before`), one after the other, each with its minutes: an
//                              agent, which settles it, or a person (`alerts.ask`), who takes it, once the model said that
//                              all that would leave may be passed on to them;
//                           4. at an hour of brief, what waited goes there too, in one message.
//   view(now)             what a page and `alta alerts` show
//
// Without an alert channel, or without the engine's own sender, nothing could ring later: the plan is then empty, so every message alerts where it is written.
// Nothing here throws out of `round`. No message, rule or word of the owner goes to a log, an event or the journal.

import { randomBytes } from "node:crypto";
import { core } from "../lib/core.mjs";
import { readAlert } from "../lib/alert.mjs";
import { CAPS } from "../lib/caps.mjs";
import { HOME } from "../lib/paths.mjs";
import { whoOn } from "../lib/paired.mjs";
import { channelSender, ownerLang, ownerZone } from "../charts/tell.mjs";
import { readJson, writePrivate } from "../decisions/store.mjs";
import { change, heardPath, M, messages, note, planPath, readAlerts, trim, writeAlerts } from "./store.mjs";

const W = await core("alerts/words.ts"), V = await core("alerts/view.ts");
const { said, waits } = V;
export { M, V, readAlerts, writeAlerts };

export const PLAN = "alta.alert-plan/0.1";
const PLAN_DAYS = 7;
/** How many messages agents may hold at once: one more alerts at once. */
const MAX_ASKED = 5;
/** A judgment without an answer is asked once more, a little later; an alert that could not leave is tried again this long. */
const TRIES = 2, JUDGE_MS = 60_000, AGAIN_MS = 20_000, RETRY_MS = 60_000, GIVE_UP_MS = 6 * 3600_000;
/** A judge that failed twice in a row is down, and not asked for each message: again after this long. One that answers is checked this often. */
const DOWN_MS = 5 * 60_000, CHECK_MS = 6 * 3600_000;
const CHANNELS = ["telegram", "discord"], MAX_PAGES = 20;
const mark = () => `==${randomBytes(6).toString("hex")}==`;

const zone = () => ownerZone() ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
const lang = () => (ownerLang() === "fr" ? "fr" : "en");
const channelOf = home => { const a = readAlert(home); return a.problem ? null : a.channel; };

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
export function planOf(file, now, { tz = zone(), home = HOME, rings = true } = {}) {
  const from = M.instantOf(M.localAt(now, tz).day, 0, tz);
  const owner = Object.fromEntries(CHANNELS.map(c => [c, whoOn(c, home)]).filter(([, w]) => w));
  return { segments: rings && channelOf(home) !== null ? M.planAhead(file, from, PLAN_DAYS, tz) : [], owner };
}


/**
 * @param {{
 *   runtime: { machine: () => string | null, answers: (id: string, verb: string) => boolean, call: (id: string, verb: string, input: object) => any },
 *   ask?: () => null | ((q: { agent: string, text: string, session: string, timeoutMs: number }) => any), agents?: () => any[], places?: () => any[],
 *   send: () => null | ((text: string, o?: { quiet?: boolean }) => any), home?: string, now?: () => number, tz?: () => string, lang?: () => "en" | "fr",
 * }} deps
 */
export function createAlerts({ runtime, send, ask = () => null, agents = () => [], places = () => [], home = HOME, now = Date.now, tz = zone, lang: language = lang }) {
  let given = "", turn = null, judging = null, fails = 0, health = /** @type {{ ok: boolean, at: number, error?: string } | null} */ (null);
  const moves = new Map();   // message id → its way to the next one asked, under way
  const tries = new Map(), later = new Map();   // message id → judgments without an answer; when what could not leave is tried again
  const can = verb => { const id = runtime.machine(); return id && runtime.answers(id, verb) ? id : null; };
  const file = () => readAlerts(home, language()).file;

  async function plan() {
    const p = planOf(file(), now(), { tz: tz(), home, rings: send() !== null }), id = can("alerts.set"), key = JSON.stringify([id, p]);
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
      for (const a of Array.isArray(r.answers) ? r.answers : []) answered(a);
      writePrivate(heardPath(home), { ...heard, [id]: seq = r.last });
    }
  }

  /** The runtime's model on a question: "yes", "no", or undefined when it gave neither (no answer, an odd one: a limit reached is said in words). */
  async function judged(text) {
    const id = can("judge");
    let r;
    try { r = id ? await runtime.call(id, "judge", { text, timeoutMs: JUDGE_MS }) : { error: "this runtime judges no message" }; } catch (e) { r = { error: String(e?.message ?? e) }; }
    const verdict = W.verdictOf(r?.reply);
    fails = verdict ? 0 : id ? fails + 1 : TRIES;
    if (verdict) health = { ok: true, at: now() };
    else if (fails >= TRIES) health = { ok: false, at: now(), error: String(r?.error ?? `an answer that is neither yes nor no: ${String(r?.reply ?? "").slice(0, 100)}`).slice(0, 300) };
    return verdict;
  }
  const down = () => health?.ok === false && now() - health.at < DOWN_MS;
  /** A mode that counts on words needs a model that answers: asked when none was yet, then now and then, so that the page says it before a message comes. */
  async function check() {
    const { interrupt } = M.modeAt(file(), now(), tz());
    if (typeof interrupt === "object" && interrupt.words && !down() && !(health?.ok && !fails && now() - health.at < CHECK_MS)) await judged(W.PROBE);
  }

  const stands = id => messages(home).find(x => x.id === id);
  const holds = m => (m?.alert === "asked" ? m.tried.at(-1) : undefined);
  /** What the last one asked made of it. */
  const noted = (m, more) => [...m.tried.slice(0, -1), { ...m.tried.at(-1), ...more }];

  /**
   * What must alert goes to the next one its mode names; when none is left, or this process may ask none, it alerts. One move
   * at a time for a message: what comes meanwhile finds it moved.
   */
  function move(id) {
    if (!moves.has(id)) moves.set(id, next(id).catch(e => { console.error(`an alert passed on: ${String(e?.message ?? e).slice(0, 200)}`); return false; }).then(given => { if (!given) change(id, { alert: "now" }, home); }).finally(() => { moves.delete(id); ring(); }));
    return moves.get(id);
  }
  async function next(id) {
    const f = file(), mode = f.modes.find(x => x.id === stands(id)?.mode), steps = mode?.interrupt?.words ? mode.before ?? [] : [];
    for (const s of steps) {
      const m = stands(id);
      if (!m || (m.tried ?? []).some(x => (s.agent ? x.agent === s.agent : x.person === s.person))) continue;
      if (s.agent ? giveAgent(m, s, mode.interrupt.words) : await givePerson(m, s, f.people?.find(p => p.id === s.person))) return true;
    }
    return false;
  }
  const until = s => new Date(now() + s.minutes * 60_000).toISOString();

  /** False when it is not asked: the message is its own, or this server may ask no agent. */
  function giveAgent(m, s, words) {
    const to = ask(), timeoutMs = s.minutes * 60_000;
    if (!to || m.agent === s.agent) return false;
    change(m.id, { alert: "asked", tried: [...(m.tried ?? []), { agent: s.agent }], until: until(s) }, home);
    void Promise.resolve().then(() => to({ agent: s.agent, session: `alta-alert-${m.id}`, text: W.handleText(words, said(m), s.minutes, mark()), timeoutMs })).catch(() => null).then(r => {
      const m2 = stands(m.id);
      if (holds(m2)?.agent !== s.agent || moves.has(m.id)) return;   // its time is over
      const { handled, did } = r?.ok && !r.running ? W.handledOf(r.reply) : { handled: false, did: undefined };
      change(m.id, { tried: noted(m2, did ? { did } : {}), ...(handled ? { alert: "brief", why: "handled" } : {}) }, home);
      if (!handled) void move(m.id);
    }).catch(e => console.error(`an alert given to an agent: ${String(e?.message ?? e).slice(0, 200)}`));
    return true;
  }

  /** What a question to a person is called: the message, and which of those asked they are. */
  const askId = (m, i) => `${m.id}-${i}`;
  /** False when they are not asked: what would leave may be private (anything but a yes of the model), or it could not be sent. */
  async function givePerson(m, s, p) {
    const id = can("alerts.ask"), at = (m.tried ?? []).length, keep = more => change(m.id, { tried: [...(m.tried ?? []), { person: s.person, ...more }] }, home);
    if (!id || !p) return false;
    const leaving = W.passedOn(said(m, agents(), [], language()), language());
    if ((await judged(W.shareText(p.share, leaving, mark()))) !== "yes") { keep({ answer: "private" }); return false; }
    const end = until(s);
    // Written before it leaves: an answer may come at once.
    change(m.id, { alert: "asked", tried: [...(m.tried ?? []), { person: s.person }], until: end }, home);
    const r = await runtime.call(id, "alerts.ask", { id: askId(m, at), channel: p.channel, to: p.to, until: end, ...W.askText(leaving, s.minutes, language()) });
    if (!r?.error) return true;
    keep({ answer: "unsent" });
    return false;
  }
  /** A person's answer, read from the runtime. Given in time, it counts even when it is read later, unless it has alerted. */
  function answered({ id, answer, at }) {
    const [mid, i] = String(id).split("-"), m = stands(mid);
    if (!holds(m)?.person || m.tried.length - 1 !== Number(i) || !(Date.parse(at) <= Date.parse(m.until)) || !["taken", "refused"].includes(answer)) return;
    change(m.id, { tried: noted(m, { answer }), ...(answer === "taken" ? { alert: "brief", why: "taken" } : {}) }, home);
    if (answer === "refused") void move(m.id);
  }
  /** Those who have had their time, or whose server stopped meanwhile: the next one, or the alert when this process is about to end. */
  function overdue(alone) {
    for (const m of messages(home)) {
      if (m.alert !== "asked" || moves.has(m.id) || now() < Date.parse(m.until)) continue;
      if (holds(m).person && !holds(m).answer) change(m.id, { tried: noted(m, { answer: "silent" }) }, home);
      if (alone) change(m.id, { alert: "now" }, home); else void move(m.id);
    }
  }

  async function settle(m, alone) {
    const f = file(), at = Date.parse(m.at);
    let d = M.decide(f, m, at, tz());
    if (d.alert === "judge") {
      const words = f.modes.find(x => x.id === d.mode)?.interrupt?.words ?? "";
      const again = tries.has(m.id), ask = again || !down();
      const verdict = ask ? await judged(W.judgeText(words, said(m), M.nextBrief(f, now(), tz()), mark())) : undefined, n = (tries.get(m.id) ?? 0) + 1;
      // This process ends, or no model judges here: nothing would ask again.
      if (!verdict && ask && n < TRIES && !alone && can("judge")) { tries.set(m.id, n); later.set(m.id, now() + AGAIN_MS); return; }
      d = M.settle(d, verdict);
    }
    tries.delete(m.id);
    later.delete(m.id);
    if (!alone && d.why === "judged-yes" && f.modes.find(x => x.id === d.mode)?.before && messages(home).filter(x => x.alert === "asked").length < MAX_ASKED) {
      change(m.id, { why: "judged-yes", mode: d.mode }, home);
      return move(m.id);
    }
    change(m.id, { alert: d.alert, why: d.why, mode: d.mode, ...(d.rule ? { rule: d.rule } : {}) }, home);
  }
  /** The judgments, one at a time, behind the rounds: a slow answer never holds the plan or a brief. */
  async function judgeAll(alone) {
    for (const m of messages(home)) if (m.alert === "new" && now() >= (later.get(m.id) ?? 0)) { await settle(m, alone); ring(); }
    if (!alone) await check();
  }

  const told = m => said(m, m.tried ? agents() : [], file().people, language());
  function ring() {
    const to = send();
    for (const m of messages(home)) {
      if (m.alert !== "now" || m.rang || now() - Date.parse(m.at) > GIVE_UP_MS || now() < (later.get(m.id) ?? 0)) continue;
      const r = to ? to(W.alertText(told(m), language())) : null;
      if (r?.ok) change(m.id, { rang: new Date(now()).toISOString() }, home);
      else later.set(m.id, now() + RETRY_MS);
    }
  }

  /** The brief of what waited, when its hour has come, or now when the owner asks: `{ count, sent }`. */
  function brief(asked = false) {
    const items = messages(home).filter(waits);
    if (!items.length || (!asked && (now() < (later.get("brief") ?? 0) || !M.briefDue(file(), Date.parse(items[0].at), now(), tz())))) return { count: items.length, sent: false };
    const r = send()?.(W.briefText(items.map(told), language(), tz()));
    if (!r?.ok) { later.set("brief", now() + RETRY_MS); return { count: items.length, sent: false }; }
    const at = new Date(now()).toISOString();
    for (const m of items) change(m.id, { briefed: at }, home);
    return { count: items.length, sent: true };
  }

  async function once(alone) {
    await plan();
    await hear();
    judging ??= judgeAll(alone).catch(() => {}).finally(() => { judging = null; });
    overdue(alone);
    ring();
    brief();
    trim(now(), home);
  }
  /** One round; two calls at once share it. */
  const round = (alone = false) => (turn ??= once(alone).catch(e => ({ error: String(e?.message ?? e) })).finally(() => { turn = null; }));
  /** The judgments under way, then what they decided: for a process that ends (the guard job, `alone`: no agent
   *  is asked, nobody would hear its answer) and the tests. */
  const settled = async ({ alone = false } = {}) => { await round(alone); await judging; await Promise.all(moves.values()); ring(); };
  /** The channels where a message can leave without a sound, on this runtime. */
  const silent = () => (can("alerts.set") ? CHANNELS : []);
  /** Whether the model judges, as it answered last (alta-alerts-0.1 §6); undefined while nothing asked it. */
  const judge = () => (health ? { ...health, at: new Date(health.at).toISOString() } : undefined);
  /** Can anything ring: the engine's own sender is there. */
  const rings = () => send() !== null;
  return { round, settled, brief, silent, rings, judge, agents: () => (ask() ? agents() : []), places: () => (can("alerts.ask") && can("judge") ? places() : []) };
}

/** What a page shows: the modes, the one of now, the next brief, and the messages since the last brief. */
export function view(now = Date.now(), { home = HOME, tz = zone(), lang: l = lang(), silent = [], rings = true, agents = [], places = [], judge = undefined } = {}) {
  return V.viewOf({ ...readAlerts(home, l), messages: messages(home), silent, agents, places, judge, channel: rings ? channelOf(home) : null, now, tz, lang: l });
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
const AGENTS_MS = 5 * 60_000;
let mine = null;
/** The alerts of this machine, over the real dispatcher and the owner's alert channel. */
export async function machineAlerts() {
  if (mine) return mine;
  const R = await import("../runtimes/index.mjs"), { sessionSpaces } = await import("../sessions/index.mjs"), { agentDirectory } = await import("../lib/agent-directory.mjs");
  // The agents no chart made, which only the runtime knows: read behind, as it runs programs.
  let own = /** @type {string[]} */ ([]), rooms = /** @type {any[]} */ ([]), looked = 0;
  const look = id => {
    if (Date.now() - looked < AGENTS_MS) return;
    looked = Date.now();
    void R.observe(id).then(o => { if (Array.isArray(o.agents)) own = o.agents.filter(a => a.present).map(a => a.agent); });
    if (R.answers(id, "alerts.places", "apply")) void R.call(id, "alerts.places", { owner: Object.fromEntries(CHANNELS.map(c => [c, whoOn(c)]).filter(([, w]) => w)) }, "apply").then(r => { if (Array.isArray(r?.places)) rooms = r.places; });
  };
  return mine ??= createAlerts({
    runtime: { machine: () => R.runtimeOnMachine(), answers: (id, v) => R.answers(id, v, "apply"), call: (id, v, input) => R.call(id, v, input, "apply") },
    send: channelSender,
    // An agent works only on a server that may ask one (--allow-ask).
    ask: () => { const id = R.runtimeOnMachine(); return CAPS.ask && id && R.answers(id, "send", "apply") ? q => R.call(id, "send", q, "apply") : null; },
    places: () => { const id = R.runtimeOnMachine(); if (id) look(id); return rooms; },
    agents: () => {
      const id = R.runtimeOnMachine();
      if (!id) return [];
      look(id);
      const all = agentDirectory(sessionSpaces, id), named = all.all().map(a => ({ id: a.name, title: a.ref.title }));
      return [...named, ...own.filter(x => !named.some(a => a.id === x)).flatMap(x => { const a = all.of(x); return a ? [{ id: x, title: a.ref.title }] : []; })];
    },
  });
}
