// Reads the replies to the emails this space sent, read only, through the machine's own Google connection (the
// program alta-google of the chart google-tools, on gog, with a constant argv; no token passes through here): the
// messages since the last time they were read (3 days at least) that answer an email of the last 60 days, and the
// delivery failures. A message answers an email when it comes from its address, from another address of the same
// company (a mail to contact@ is answered by a person), or from anywhere under the email's own subject ("Re: …").
// Each one is marked here, never by an agent: `stop` when it asks for no more email, `bounce` when the address does not
// exist; `to` names the addresses written to that it answers. Both end every email to them. Writes `inbox`:
// replies.json (with `why` when the mailbox could not be read whole), and items.json with one item when there is
// something new to sort (none otherwise, and the step sort does not run).
import { spawnSync } from "node:child_process";
import { accessSync, constants } from "node:fs";
import { delimiter, join } from "node:path";
import { address, daysSince, domainOf, done, folder, history, step, writeJson } from "./lib.mjs";

/** Words that ask for no more email wherever they stand. The word "stop" alone is read apart (asksToStop). */
export const STOP = /\b(unsubscribe|remove me|opt[ -]?out|stop (e-?mail|mail|writ|contact|messag|send)\w*|d[ée]sinscri\w*|d[ée]sabonne\w*|ne plus (me |nous )?(contacter|[ée]crire)|retirez[- ]moi|plus d'emails?|no more emails?)/i;
const BOUNCE_FROM = /mailer-daemon|postmaster|mail delivery/i;
const EMAILS = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
/** The domains whose addresses are people's own, not a company's: only the exact address answers for itself. */
const SHARED = /^((gmail|googlemail|icloud|me|mac|aol|msn|protonmail|laposte|orange|wanadoo|free|sfr|neuf|bbox|numericable|skynet|telenet|bluewin|libero|web|t-online|zoho|fastmail)\.[a-z]{2,3}|(outlook|hotmail|live|yahoo|ymail|gmx)\.[a-z.]{2,6}|proton\.me|pm\.me)$/;
const PREFIX = /^((re|r[ée]p|fwd?|tr|aw|wg|sv|rv)\s*:\s*)+/i;
/** Most messages alta-google gives for one search: a full answer may hide others. */
const MAX = 25;

const plain = s => String(s ?? "").replace(/\s+/g, " ").trim().toLowerCase();
/** What the person wrote: the text before the email quoted under it. */
const own = text => String(text ?? "").split(/\bOn .{4,120}? wrote:|\bLe .{4,120}? a écrit|-{2,} ?(?:Original Message|Message d'origine)|(?:^|\s)>/)[0].trim();
/** The word "stop" alone asks to stop when the reply opens with it or is only a few words; "could you stop by" does not. */
function asksToStop(text) {
  const bare = /\bstop\b(?! (by|in|over|at)\b)/i;
  return STOP.test(text) || /^\W*stop\b(?! (by|in|over|at)\b)/i.test(text) || (text.split(/\s+/).length <= 6 && bare.test(text));
}

const input = step();
const out = folder(input.writes.inbox);
const h = history(input.dir, { space: input.space });
const finish = (replies, why) => {
  writeJson(join(out, "replies.json"), { at: new Date().toISOString(), replies, ...(why ? { why: why.en } : {}) });
  const some = {
    en: `${replies.length} new repl${replies.length === 1 ? "y" : "ies"}`,
    fr: `${replies.length} ${replies.length > 1 ? "nouvelles réponses" : "nouvelle réponse"}`,
  };
  writeJson(join(out, "items.json"), { items: replies.length ? [{ id: "today", title: some.en }] : [] });
  done(...(why ? [`Replies not read${replies.length ? " to the end" : ""}: ${why.en}${replies.length ? ` (${some.en})` : ""}`, `Réponses non lues${replies.length ? " jusqu'au bout" : ""} : ${why.fr}${replies.length ? ` (${some.fr})` : ""}`] : [some.en, some.fr]));
};

const mails = h.sent.filter(s => daysSince(s.at) < 60);
const recent = [...new Set(mails.map(s => s.to))];
if (!recent.length) finish([], null);

function program() {
  const dirs = [...String(process.env.PATH ?? "").split(delimiter), join(process.env.HOME ?? "", ".local/bin")];
  for (const d of dirs.filter(Boolean)) {
    const p = join(d, "alta-google");
    try { accessSync(p, constants.X_OK); return p; } catch {}
  }
  return null;
}
const bin = program();
if (!bin) finish([], { en: "the Google tools are not installed on this machine (the chart google)", fr: "les outils Google ne sont pas installés sur cette machine (le chart google)" });
function google(...args) {
  const r = spawnSync(bin, [...args, "--json"], { encoding: "utf8", timeout: 120_000, maxBuffer: 8 * 1024 * 1024, env: process.env });
  if (r.error) return { error: { en: "alta-google did not start", fr: "alta-google n'a pas démarré" } };
  if (r.status === 3) return { error: { en: "Google is not connected", fr: "Google n'est pas connecté" } };
  try { return { json: JSON.parse((r.stdout ?? "").trim().split("\n").pop() ?? "") }; } catch { return { error: { en: "Google could not be read", fr: "Google n'a pas pu être lu" } }; }
}
function mail(query) {
  const r = google("mail", "--query", query, "--max", String(MAX));
  return r.error || Array.isArray(r.json) ? { error: r.error, list: r.json } : { error: { en: "Google could not be read", fr: "Google n'a pas pu être lu" } };
}

// The replies come to the address the emails left from: another mailbox read says nothing about them.
const senders = [...new Set(mails.map(s => s.from).filter(Boolean))];
if (senders.length) {
  const s = google("status");
  if (s.error) finish([], s.error);
  const box = address(s.json?.email);
  const other = senders.find(a => a !== box);
  if (other) finish([], { en: `the emails left from ${other}, and Google is connected to ${box ?? "no address"}`, fr: `les e-mails sont partis de ${other}, et Google est connecté à ${box ?? "aucune adresse"}` });
}

const seen = new Set(h.replies.map(r => r.id));
const company = a => (SHARED.test(domainOf(a)) ? null : domainOf(a));
const bySubject = new Map();
for (const s of mails) {
  const k = plain(s.subject).replace(PREFIX, "");
  if (k) bySubject.set(k, new Set([...(bySubject.get(k) ?? []), s.to]));
}
/** The addresses written to that a message answers. */
function answers(from, subject) {
  const d = domainOf(from), re = plain(subject), about = re.replace(PREFIX, "");
  return recent.filter(a => a === from || (company(a) && (d === company(a) || d.endsWith(`.${company(a)}`))) || (about !== re && bySubject.get(about)?.has(a)));
}

const days = Math.max(3, Math.ceil(daysSince(h.read ?? mails[0].at)) + 1);
const replies = [];
/** Reads one search; one whose answer is full is cut in two, so that nothing stays behind the first messages. */
function read(terms) {
  const r = mail(`newer_than:${days}d -in:sent {${terms.join(" ")}}`);
  if (r.error) return r.error;
  if (r.list.length >= MAX && terms.length > 1) {
    const half = terms.length >> 1;
    return read(terms.slice(0, half)) ?? read(terms.slice(half));
  }
  for (const m of r.list) {
    const from = address(String(m.from ?? "").match(EMAILS)?.at(-1));
    const to = from && !BOUNCE_FROM.test(String(m.from)) ? answers(from, m.subject) : [];
    if (!m.id || seen.has(m.id) || !to.length) continue;
    seen.add(m.id);
    // The subject is the person's words only when it is not the one they answer.
    const subject = plain(m.subject).replace(PREFIX, "");
    const text = own(m.snippet);
    replies.push({
      id: String(m.id), from, to, at: m.date || new Date().toISOString(), subject: String(m.subject ?? "").slice(0, 200), snippet: String(m.snippet ?? "").slice(0, 200),
      stop: asksToStop(text) || (!bySubject.has(subject) && asksToStop(subject)), bounce: false,
    });
  }
  return null;
}
const quoted = s => String(s).replace(/["{}]/g, " ").replace(/\s+/g, " ").trim();
const terms = [...new Set([...recent.map(a => `from:${company(a) ?? a}`), ...[...bySubject.keys()].map(s => `subject:"${quoted(s)}"`)])];
let why = null;
for (let i = 0; i < terms.length && !why; i += 15) why = read(terms.slice(i, i + 15));

const sentTo = new Set(recent);
const b = why ? { list: [] } : mail(`newer_than:${days}d {from:mailer-daemon from:postmaster}`);
for (const m of b.list ?? []) {
  if (!m.id || seen.has(m.id) || !BOUNCE_FROM.test(String(m.from ?? ""))) continue;
  const to = (String(m.snippet ?? "").match(EMAILS) ?? []).map(address).find(a => a && sentTo.has(a));
  if (!to) continue;
  seen.add(m.id);
  replies.push({ id: String(m.id), from: to, at: m.date || new Date().toISOString(), subject: String(m.subject ?? "").slice(0, 200), snippet: "", stop: false, bounce: true });
}
finish(replies, why ?? b.error ?? null);
