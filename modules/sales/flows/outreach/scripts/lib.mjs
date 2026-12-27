// What the scripts of the chart sales share: the step's input, files, and the history of the space read from the runs'
// own folders (who was written to, when, who answered, who asked to stop). Never an agent's word: what the steps did.
// A flow is copied alone onto the machine, so each flow of the chart carries its own copy of this file.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

/** The step's input (alta.flow-step/0.1), read from standard input. */
export const step = () => JSON.parse(readFileSync(0, "utf8"));

export const readJson = file => JSON.parse(readFileSync(file, "utf8"));
export function writeJson(file, value) { writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`); }
export function folder(path) { mkdirSync(path, { recursive: true }); return path; }
export const tryJson = file => { try { return readJson(file); } catch { return null; } };

/** Words in the two languages; one text is the same in both (a name, what a program answered). 300 characters each. */
const both = (en, fr = en) => (typeof en === "object" ? both(en.en, en.fr) : { en: String(en).slice(0, 300), fr: String(fr).slice(0, 300) });

/** Ends the step with a failure, its reason on the last line, in English and in French. */
export function fail(en, fr) {
  process.stdout.write(`${JSON.stringify({ error: both(en, fr) })}\n`);
  process.exit(1);
}

/** Ends the step with a short note shown to people, in English and in French. */
export function done(en, fr) {
  process.stdout.write(`${JSON.stringify({ note: both(en, fr) })}\n`);
  process.exit(0);
}

/** A file of a folder a step wrote, by name, or undefined. */
export function fileIn(dir, name) {
  const p = dir ? join(dir, name) : "";
  return p && existsSync(p) ? p : undefined;
}

/** An email address, lower case, or null. One address, no name, no display part. */
const EMAIL = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;
export function address(v) {
  const s = String(v ?? "").trim().toLowerCase().replace(/^mailto:/, "");
  return s.length <= 254 && EMAIL.test(s) && !s.includes("..") ? s : null;
}
export const domainOf = a => String(a ?? "").split("@")[1] ?? "";

/** A site's host without www., lower case, or null. */
export function siteHost(v) {
  try {
    const u = new URL(/^https?:\/\//i.test(String(v)) ? String(v) : `https://${v}`);
    return u.hostname.toLowerCase().replace(/^www\./, "") || null;
  } catch { return null; }
}

export function localDay(d) {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}
export const daysSince = (iso, now = Date.now()) => (now - new Date(iso).getTime()) / 864e5;

/** Why no follow-up may leave now, or null: without the replies of the last day, one could reach a person who answered. */
export const repliesUnread = h => (h.read && daysSince(h.read) <= 1 ? null
  : h.read ? { en: "the replies were not read in the last 24 hours", fr: "les réponses n'ont pas été lues depuis 24 heures" }
  : { en: "the replies were never read", fr: "les réponses n'ont jamais été lues" });

/**
 * The history of this chart's work in the space, read from the runs beside this one (same folder of runs, same space,
 * a flow of the chart sales):
 *   sent:    every email sent { from, to, domain, company, lead, step, subject, messageId, at, run }, oldest first
 *   seen:    the sites already found by a search, host → the day first seen
 *   replies: every reply read { id, from, at, stop, bounce }, once per address it speaks for: the one that wrote it, and
 *            the ones written to that it answers (the flow replies names them in `to`)
 *   stops:   the addresses that asked to stop or bounced, for ever
 *   read:    the last time the replies were really read (ISO), or null
 */
export function history(runDir, { space, chart = "sales" } = {}) {
  const out = { sent: [], seen: new Map(), replies: [], stops: new Set(), read: null };
  const root = dirname(runDir);
  let ids = [];
  try { ids = readdirSync(root); } catch { return out; }
  for (const id of ids) {
    const dir = join(root, id);
    if (dir === runDir) continue;
    const run = tryJson(join(dir, "run.json"));
    if (!run || (run.space ?? null) !== (space ?? null)) continue;
    if (tryJson(join(dir, "flow", "flow.json"))?.chart !== chart) continue;
    const at = run.startedAt ?? new Date(0).toISOString();
    const mails = tryJson(join(dir, "work", "sent", "sent.json"));
    for (const s of mails?.sent ?? []) {
      const to = address(s?.to);
      if (to) out.sent.push({ ...s, from: address(mails.from), to, domain: domainOf(to), run: run.id ?? id });
    }
    for (const c of tryJson(join(dir, "work", "companies", "companies.json"))?.companies ?? []) {
      const h = siteHost(c?.website);
      if (h && (!out.seen.has(h) || out.seen.get(h) > at)) out.seen.set(h, at);
    }
    const inbox = tryJson(join(dir, "work", "inbox", "replies.json"));
    if (inbox && !inbox.why && String(inbox.at ?? at) > String(out.read ?? "")) out.read = inbox.at ?? at;
    for (const r of inbox?.replies ?? []) {
      for (const from of new Set([r?.from, ...(r?.to ?? [])].map(address))) {
        if (!from) continue;
        out.replies.push({ id: r.id, from, at: r.at ?? at, stop: !!r.stop, bounce: !!r.bounce });
        if (r.stop || r.bounce) out.stops.add(from);
      }
    }
  }
  out.sent.sort((a, b) => String(a.at).localeCompare(String(b.at)));
  return out;
}
