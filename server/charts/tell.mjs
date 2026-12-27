// Telling (RFC 0004 §5h, D12): what the guard did, in words, for the owner. One record, the journal line
// (server/charts/guard.mjs, `actions.jsonl`); the same facts everywhere:
//
//   the local inbox       `inbox(lines)`: one line per repair that ran (and its outcome), per todo that opens, per stop,
//                         in English and French, written from the journal with no model; `GET /api/repairs` serves it.
//                         A line is new until a `told` line covers it (the owner saw it in the inbox, or was told it on
//                         the external channel).
//   the external channel  the owner's alert channel (~/.config/alta/alert.json, telegram-bot or ntfy), through the
//                         engine's own sender `pulse.py tell` (direct HTTPS, the text on stdin, never in argv):
//                         - at once, when a person must act (a todo opens) or when the guard stops for an incident
//                           (it gives up, or the proof flaps) or pauses every repair (the circuit breaker); once per
//                           incident and per kind, never twice;
//                         - once a day (the first round from 08:00, owner's time zone), one summary of the repairs
//                           that succeeded (`fixed`) since the last one; nothing when there were none.
//                         No alert channel: nothing leaves the machine, the inbox still has every line.
//   the `told` lines      each message that left is one journal line { marker: "TOLD", result: "told", where, about:
//                         "todo" | "stop" | "summary" | "seen", upTo, count?, chart?, proof?, object?, target? }:
//                         `where` the channel (`telegram-bot`, `ntfy`, or `inbox` when the owner saw the inbox),
//                         `upTo` the `at` of the newest line it covers. Never the text, never a value.
//   `lastRepair`          `lastRepairs(lines)`: per object of the document, its last journal line that names a repair.
//
// The messages address nobody (no "you"), in the owner's language when the server knows it (the engine's answers file
// `language`, else Alta's save `lang`, else English), in words: the chart's and the proof's titles, the repair's
// title or the words of its kind; never an id when a word exists.
// State: ~/.local/state/alta/guard/tell.json (mode 600): { cursor, sent, pending, summaryDay, summaryUpTo }.
// Tests and ALTA_SANDBOX=1 never send: the default sender is off there; tests pass their own `send`.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { HOME, SAVE } from "../lib/paths.mjs";
import { installedChart, sources } from "../lib/charts.mjs";
import { core } from "../lib/core.mjs";

const R = await core("charts/repairs.ts");
const SP = await core("spaces/spaces.ts");

export const tellPath = () => join(HOME, ".local/state/alta/guard/tell.json");
/** The hour (owner's time zone) from which the day's summary goes. */
export const SUMMARY_HOUR = 8;
const DAY = 24 * 3600 * 1000;
/** A message that could not leave is tried again each round for this long, then dropped (the inbox keeps the line). */
const PENDING_MS = DAY;
/** On a first round, the journal lines older than this are not told again. */
const FIRST_LOOK_MS = 15 * 60 * 1000;
const MAX_SUMMARY_LINES = 12;

const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
function writePrivate(file, data) {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const tmp = `${file}.${randomBytes(3).toString("hex")}`;
  writeFileSync(tmp, JSON.stringify(data) + "\n", { mode: 0o600 });
  renameSync(tmp, file);
}
const ms = at => Date.parse(at);
const isText = t => t && typeof t === "object" && typeof t.en === "string" && t.en.trim() && typeof t.fr === "string" && t.fr.trim();
const t = (en, fr) => ({ en, fr });

// ---------------------------------------------------------------- words

/** The words of each repair kind: what was done, after the name of what it was done to. */
const KIND_WORDS = {
  "service.restart": t("restarted", "redémarré"),
  "model.pull": t("model downloaded again", "modèle téléchargé à nouveau"),
  "runtime.recover": t("runtime started again", "moteur relancé"),
  "runtime.link": t("Alta linked to the runtime again", "Alta relié de nouveau au runtime"),
  "runtime.rollback": t("back to the last version that worked", "revenu à la dernière version qui marchait"),
  "runtime.settings": t("last settings that worked put back", "derniers réglages qui marchaient remis"),
  "disk.clean": t("space freed", "place libérée"),
  "automations.follow": t("new text given", "nouveau texte donné"),
  "instructions.restore": t("rules put back", "règles remises"),
  "signin.refresh": t("sign-in renewed", "connexion renouvelée"),
  "channel.reconnect": t("channel reconnected", "canal rebranché"),
  "automation.rerun": t("automation run again", "automatisation relancée"),
  "part.reapply": t("put back in place", "remis en place"),
  "signin.again": t("signed in again", "nouvelle connexion"),
  "channel.pair": t("paired again", "appairé à nouveau"),
};

/** Why a todo opened, from an `asked` line's reason and class. */
const TODO_WORDS = {
  person: t("a person must act (a sign-in, a pairing or a choice)", "une personne doit agir (une connexion, un appairage ou un choix)"),
  money: t("the repair may cost money: it waits for a yes", "la réparation peut coûter de l'argent : elle attend un oui"),
  data: t("the repair would touch data: it waits for a yes", "la réparation toucherait des données : elle attend un oui"),
  "not-granted": t("the repair waits for a yes", "la réparation attend un oui"),
  "nothing-declared": t("no automatic repair exists for it: it is to be done by hand", "aucune réparation automatique n'existe : elle est à faire à la main"),
  "switch-off": t("automatic repair is off on this machine", "la réparation automatique est coupée sur cette machine"),
  "daily-cap": t("the day's limit of repairs is reached", "la limite de réparations du jour est atteinte"),
  tried: t("it was put back once and is missing again: it waits for a yes", "il a été remis une fois et manque de nouveau : il attend un oui"),
  todo: t("a step is to be done", "une étape est à faire"),
};

/** The words of one chart's things, as its instance in `space` has them: its title, a proof's, a repair's (null when the chart is gone or has none). */
export function chartWords(chartId, space, lookup = installedChart) {
  let c = null;
  try { c = lookup(chartId, space)?.chart ?? null; } catch { /* an unknown chart: no chart */ }
  const title = isText(c?.title) ? c.title : null;
  return {
    chart: title,
    proof: id => { const p = (c?.proofs?.alive ?? []).find(x => x.id === id); return isText(p?.title) ? p.title : null; },
    repair: id => { const r = (c?.repairs ?? []).find(x => x.id === id); return isText(r?.title) ? r.title : null; },
  };
}

/** The owner's language: "fr" or "en". */
export function ownerLang() {
  let l = "";
  try { l = String(sources().owner.language ?? ""); } catch { /* no sources: no language */ }
  if (!l) l = String(readJson(SAVE)?.lang ?? "");
  return /^(fr|fran[cç]ais|french)/i.test(l.trim()) ? "fr" : "en";
}
/** The owner's time zone (the engine's answers file), else the machine's. */
export function ownerZone() {
  try {
    const z = sources().owner.timezone;
    if (typeof z === "string" && z) { new Intl.DateTimeFormat("en", { timeZone: z }); return z; }
  } catch { /* not a time zone: the next one */ }
  return undefined;
}
const clock = (at, zone) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, ...(zone ? { timeZone: zone } : {}) }).format(new Date(at));
const localDay = (now, zone) => new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", ...(zone ? { timeZone: zone } : {}) }).format(new Date(now));
const localHour = (now, zone) => Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, ...(zone ? { timeZone: zone } : {}) }).format(new Date(now))) % 24;

// ---------------------------------------------------------------- what a line is

/** A stop of the guard (RFC 0004 §5e) told at once: giving up, flapping, the circuit breaker's pause. */
const isStop = l => l.result === "gave-up" || l.result === "paused" || (l.result === "asked" && l.reason === "flapping");
/** A todo that opens (a person must act): a `todo` line, or a request the guard cannot answer by itself. */
const isTodo = l => l.result === "todo" || (l.result === "asked" && !!l.chart && ["not-safe", "not-granted", "nothing-declared", "switch-off", "daily-cap", "tried"].includes(l.reason));

/**
 * What a journal line is for the inbox: "repair" (a run and its outcome), "todo", "stop", or null (not told: a told
 * line, the policy warning, a request that a stop line already tells).
 */
export function lineKind(l) {
  if (!l || l.verb !== "repair" || !l.chart) return null;
  if (l.result === "ran" || l.result === "failed" || l.result === "fixed") return "repair";
  if (isStop(l)) return "stop";
  if (isTodo(l)) return "todo";
  if (l.result === "asked" && l.reason === "paused") return "stop";
  return null;
}

/** One line in words, in English and French. `words`: chartWords of its chart; `zone`: the owner's time zone. */
export function lineText(l, words = chartWords(l.chart, l.space), zone = ownerZone()) {
  const what = words.proof(l.proof) ?? words.chart ?? t(String(l.chart), String(l.chart));
  const name = words.chart && words.proof(l.proof) ? t(`${words.chart.en} · ${what.en}`, `${words.chart.fr} · ${what.fr}`) : what;
  const done = (KIND_WORDS[l.kind] ?? words.repair(l.repair) ?? t("repaired", "réparé"));
  const at = clock(l.at, zone);
  if (l.reason === "outdated" && l.result === "ran") return t(`${name.en}: update started at ${at}, checking.`, `${name.fr} : mise à jour lancée à ${at}, vérification en cours.`);
  if (l.reason === "outdated" && l.result === "failed") return t(`${name.en}: the update failed at ${at}.`, `${name.fr} : la mise à jour a échoué à ${at}.`);
  if (l.reason === "outdated" && l.result === "fixed") return t(`${name.en}: up to date since ${at}.`, `${name.fr} : à jour depuis ${at}.`);
  if (l.outdated === true && l.result === "asked") return t(`${name.en}: an update asks for one more permission and waits for an agreement in Alta.`, `${name.fr} : une mise à jour demande une autorisation de plus et attend un accord dans Alta.`);
  if (l.result === "ran") return t(`${name.en}: ${done.en} at ${at}, checking.`, `${name.fr} : ${done.fr} à ${at}, vérification en cours.`);
  if (l.result === "failed") return t(`${name.en}: the repair (${done.en}) failed at ${at}.`, `${name.fr} : la réparation (${done.fr}) a échoué à ${at}.`);
  if (l.result === "fixed") return t(`${name.en}: ${done.en} at ${at}, works again.`, `${name.fr} : ${done.fr} à ${at}, fonctionne à nouveau.`);
  if (l.result === "gave-up") return t(`${name.en} still fails after the repairs tried (${at}). It is tried again every 6 hours; a person should look.`,
    `${name.fr} échoue encore après les réparations essayées (${at}). Un nouvel essai a lieu toutes les 6 heures ; une personne devrait regarder.`);
  if (l.result === "paused") return t(`Automatic repairs paused at ${at}: too many runs on this machine in 24 hours (${name.en}). They resume from Alta or with "alta repairs resume".`,
    `Réparations automatiques en pause à ${at} : trop d'essais sur cette machine en 24 heures (${name.fr}). Elles reprennent depuis Alta ou avec « alta repairs resume ».`);
  if (l.result === "asked" && l.reason === "flapping") return t(`${name.en} failed again and again in 24 hours: automatic repair stopped for it at ${at}. A person must look.`,
    `${name.fr} a échoué encore et encore en 24 heures : la réparation automatique s'est arrêtée à ${at}. Une personne doit regarder.`);
  if (l.result === "asked" && l.reason === "paused") return t(`${name.en} fails, and automatic repairs are paused (${at}).`, `${name.fr} échoue, et les réparations automatiques sont en pause (${at}).`);
  const why = TODO_WORDS[l.result === "todo" ? "todo" : l.reason === "not-safe" ? l.class : l.reason] ?? TODO_WORDS.todo;
  return t(`${name.en} fails (${at}): ${why.en}.`, `${name.fr} échoue (${at}) : ${why.fr}.`);
}

/** Does a `told` line cover this line (its `upTo` at or after it, and what it told)? */
function covers(told, l) {
  if (!told.upTo || ms(told.upTo) < ms(l.at)) return false;
  if (told.where === "inbox" || told.about === "seen") return true;
  if (told.about === "summary") return l.result === "fixed" || l.result === "ran";
  return told.upTo === l.at && told.chart === l.chart && (told.proof ?? null) === (l.proof ?? null);
}

/**
 * The local inbox from the journal's lines (oldest first): the newest first, at most `max`:
 * [{ at, kind: "repair" | "todo" | "stop", chart, proof?, object?, result, text: { en, fr }, new }].
 */
export function inbox(lines, { max = 50, words = chartWords, zone = ownerZone() } = {}) {
  const told = lines.filter(l => l.result === "told");
  const cache = new Map();
  const w = l => { const k = `${l.space ?? ""}/${l.chart}`; if (!cache.has(k)) cache.set(k, words(l.chart, l.space)); return cache.get(k); };
  const out = [];
  for (const l of lines) {
    const kind = lineKind(l);
    if (!kind) continue;
    out.push({ at: l.at, kind, chart: l.chart, ...(l.proof ? { proof: l.proof } : {}), ...(l.object ? { object: l.object } : {}), result: l.result,
      text: lineText(l, w(l), zone), new: !told.some(x => covers(x, l)) });
  }
  return out.reverse().slice(0, max);
}

/** `lastRepair` of each object (alta.system/1): its last journal line that names a repair: object id → { at, repair, kind, result }. */
export function lastRepairs(lines) {
  const out = new Map();
  for (const l of lines ?? []) {
    if (!l || typeof l.object !== "string" || typeof l.repair !== "string" || !/^[a-z][a-z0-9-]{0,40}$/.test(l.repair) || !R.repairKind(l.kind) || Number.isNaN(Date.parse(l.at))) continue;
    if (!["ran", "failed", "fixed", "asked", "gave-up", "paused", "todo"].includes(l.result)) continue;
    out.set(l.object, { at: l.at, repair: l.repair, kind: l.kind, result: l.result });
  }
  return out;
}

// ---------------------------------------------------------------- the external channel

/**
 * The owner's channel: `send(text, { quiet? }) → { ok, where?, none? }` (`quiet`: without a sound; `none`: no channel to tell). Off under ALTA_SANDBOX=1
 * and when the engine's sender is not installed (~/.local/bin/pulse.py): then nothing leaves the machine.
 */
export function channelSender() {
  if (process.env.ALTA_SANDBOX === "1") return null;
  const bin = join(HOME, ".local/bin/pulse.py");
  if (!existsSync(bin)) return null;
  return (text, { quiet = false } = {}) => {
    const r = spawnSync("/usr/bin/python3", ["-I", bin, "tell", ...(quiet ? ["--quiet"] : [])], { input: text, timeout: 30_000, encoding: "utf8", stdio: ["pipe", "pipe", "ignore"] });
    const line = String(r.stdout ?? "").trim().split("\n").pop() ?? "";
    if (r.status === 0 && line.startsWith("SENT ")) return { ok: true, where: line.slice(5).trim() || "channel" };
    if (r.status === 0 && line.startsWith("SKIP")) return { ok: false, none: true };
    return { ok: false };
  };
}

/** The day's summary text, in one language: the repairs that succeeded. */
export function summaryText(fixed, lang, { words = chartWords, zone = ownerZone() } = {}) {
  const n = fixed.length;
  const head = lang === "fr" ? `Réparations automatiques depuis le dernier résumé : ${n} réussie${n > 1 ? "s" : ""}.` : `Automatic repairs since the last summary: ${n} succeeded.`;
  const rows = fixed.slice(-MAX_SUMMARY_LINES).map(l => `- ${lineText(l, words(l.chart, l.space), zone)[lang]}`);
  const more = n > MAX_SUMMARY_LINES ? [lang === "fr" ? `(et ${n - MAX_SUMMARY_LINES} de plus, dans Alta)` : `(and ${n - MAX_SUMMARY_LINES} more, in Alta)`] : [];
  return [head, ...rows, ...more].join("\n");
}

/**
 * Tells what this round wrote to the journal (the guard calls it at the end of each round). `{ now, guard, send?,
 * words?, lang?, zone? }`: `guard` the guard's state (to know each incident), `send` the channel (channelSender()
 * by default; tests pass a fake). Returns { sent: [{ about, where }], pending }.
 * @param {{ now?: number, guard?: any, send?: (text: string) => any, words?: any, lang?: string, zone?: string }} [opts]
 */
export async function tellRound({ now = Date.now(), guard = {}, send = channelSender(), words = chartWords, lang = ownerLang(), zone = ownerZone() } = {}) {
  const G = await import("./guard.mjs");
  const st = readJson(tellPath()) ?? {};
  st.sent = st.sent && typeof st.sent === "object" ? st.sent : {};
  st.pending = Array.isArray(st.pending) ? st.pending : [];
  const cursor = typeof st.cursor === "string" ? ms(st.cursor) : now - FIRST_LOOK_MS;
  const lines = G.ledgerLines(2000);
  const fresh = lines.filter(l => ms(l.at) > cursor && ms(l.at) <= now && l.result !== "told");
  const out = { sent: [], pending: 0 };

  // At once: a todo that opens, a stop. One message per incident and per kind (the incident: its opening time).
  for (const l of fresh) {
    const kind = lineKind(l);
    if (kind !== "todo" && kind !== "stop") continue;
    if (l.result === "asked" && l.reason === "paused") continue;    // the owner's own pause, or a pause already told
    const inc = guard?.proofs?.[SP.guardKey(l.space, l.chart, l.proof)]?.incident;
    const key = l.result === "paused" ? `pause@${l.at}` : `${SP.guardKey(l.space, l.chart, l.proof)}@${inc?.openedAt ?? ms(l.at)}:${kind}`;
    if (st.sent[key] || st.pending.some(p => p.key === key)) continue;
    st.pending.push({ key, about: kind, line: { at: l.at, chart: l.chart, space: l.space, proof: l.proof, object: l.object, target: l.target, result: l.result, reason: l.reason, class: l.class, repair: l.repair, kind: l.kind, outdated: l.outdated } });
  }
  const stillPending = [];
  for (const p of st.pending) {
    if (now - ms(p.line.at) > PENDING_MS) continue;
    const r = send ? await send(lineText(p.line, words(p.line.chart, p.line.space), zone)[lang]) : { ok: false, none: true };
    if (r?.ok) {
      st.sent[p.key] = now;
      G.ledger({ marker: "TOLD", result: "told", where: r.where ?? "channel", about: p.about, upTo: p.line.at, chart: p.line.chart,
        ...(p.line.proof ? { proof: p.line.proof } : {}), ...(p.line.object ? { object: p.line.object } : {}), ...(p.line.target ? { target: p.line.target } : {}) }, now);
      out.sent.push({ about: p.about, where: r.where ?? "channel" });
    } else if (r?.none) st.sent[p.key] = now;                      // nowhere to tell: the inbox has it
    else stillPending.push(p);
  }
  st.pending = stillPending;
  out.pending = stillPending.length;

  // Once a day: the repairs that succeeded since the last summary; nothing when there were none.
  const today = localDay(now, zone);
  if (st.summaryDay !== today && localHour(now, zone) >= SUMMARY_HOUR) {
    const since = typeof st.summaryUpTo === "string" ? ms(st.summaryUpTo) : now - DAY;
    const fixed = lines.filter(l => l.result === "fixed" && l.chart && ms(l.at) > since && ms(l.at) <= now);
    if (!fixed.length) st.summaryDay = today;
    else {
      const upTo = fixed.at(-1).at;
      const r = send ? await send(summaryText(fixed, lang, { words, zone })) : { ok: false, none: true };
      if (r?.ok) {
        G.ledger({ marker: "TOLD", result: "told", where: r.where ?? "channel", about: "summary", upTo, count: fixed.length }, now);
        out.sent.push({ about: "summary", where: r.where ?? "channel" });
      }
      if (r?.ok || r?.none) { st.summaryDay = today; st.summaryUpTo = upTo; }
    }
  }

  for (const [k, at] of Object.entries(st.sent)) if (typeof at !== "number" || now - at > 7 * DAY) delete st.sent[k];
  st.cursor = new Date(now).toISOString();
  writePrivate(tellPath(), st);
  return out;
}

/** The owner saw the local inbox: one `told` line, `where: "inbox"`, up to its newest line. Returns { ok, upTo? }. */
export async function markSeen(now = Date.now()) {
  const G = await import("./guard.mjs");
  const lines = G.ledgerLines(2000);
  const last = [...lines].reverse().find(l => lineKind(l));
  if (!last) return { ok: true };
  const told = lines.filter(l => l.result === "told");
  if (told.some(x => x.where === "inbox" && x.upTo && ms(x.upTo) >= ms(last.at))) return { ok: true, upTo: last.at };
  G.ledger({ marker: "TOLD", result: "told", where: "inbox", about: "seen", upTo: last.at }, now);
  return { ok: true, upTo: last.at };
}
