// Before anything is written: which addresses may be written to today. For each company the step research read, the
// address it found on the company's own site (or in OpenStreetMap), checked here: its form, its domain's mail servers
// (DNS, MX then A), never written to before, never asked to stop, never bounced, no other address of its domain written
// to in the last 90 days. Then the follow-ups that are due, from the emails sent before: a second email 4 days after
// the first, a third 5 days after the second, never after any reply, and none while the replies of the last day are not
// read (the flow replies). Writes `todo` (todo.json): the only addresses the
// step send will accept.
import { promises as dns } from "node:dns";
import { join } from "node:path";
import { address, daysSince, domainOf, done, fail, fileIn, folder, history, readJson, repliesUnread, siteHost, step, writeJson } from "./lib.mjs";

export const FOLLOW_UP_DAYS = { 2: 4, 3: 5 };
export const MAX_FOLLOW_UPS = 20;
const ROLE = /^(contact|info|hello|bonjour|accueil|office|admin|sales|commercial|team|equipe|mail|service|support)@/;
const NEVER = /^(no-?reply|noreply|postmaster|abuse|mailer-daemon|privacy|rgpd|gdpr|dpo|jobs|recrutement|careers|rh|hr)@/;

const input = step();
const out = folder(input.writes.todo);
const leadsFile = fileIn(input.reads.leads, "leads.json");
const leads = leadsFile ? (readJson(leadsFile).leads ?? []) : [];
const companiesFile = fileIn(input.reads.companies, "companies.json");
const companies = new Map((companiesFile ? readJson(companiesFile).companies ?? [] : []).map(c => [c.id, c]));
const h = history(input.dir, { space: input.space });
const sentTo = new Set(h.sent.map(s => s.to));
const recentDomains = new Set(h.sent.filter(s => daysSince(s.at) < 90).map(s => s.domain));
const answered = new Set(h.replies.map(r => r.from));

/** The domain has mail servers: MX, else an address (RFC 5321 §5.1). Fake answers only in the sandbox's tests. */
const fake = process.env.ALTA_SANDBOX === "1" && process.env.ALTA_SALES_FAKE_MX ? new Set(process.env.ALTA_SALES_FAKE_MX.split(",")) : null;
async function receives(domain) {
  if (fake) return fake.has(domain);
  const t = ms => new Promise((_, no) => setTimeout(() => no(new Error("timeout")), ms));
  try { const mx = await Promise.race([dns.resolveMx(domain), t(8000)]); if (mx.some(m => m.exchange)) return true; } catch {}
  try { const a = await Promise.race([dns.resolve(domain), t(8000)]); return a.length > 0; } catch { return false; }
}

const fresh = [], left = [];
const taken = new Set();
for (const l of leads.slice(0, 30)) {
  const c = companies.get(l?.company) ?? {};
  const host = siteHost(c.website ?? l?.website);
  const to = address(l?.email);
  const why = !to ? "no address published"
    : NEVER.test(to) ? "an address that is not for this"
    : h.stops.has(to) ? "asked to stop or bounced"
    : sentTo.has(to) || taken.has(to) ? "already written to"
    : recentDomains.has(domainOf(to)) ? "this company was written to in the last 90 days"
    : !(await receives(domainOf(to))) ? "the domain receives no mail"
    : null;
  if (why) { left.push({ company: c.name ?? l?.name, to: to ?? undefined, why }); continue; }
  taken.add(to);
  fresh.push({
    lead: String(l.company ?? `l${fresh.length + 1}`), company: String(c.name ?? l.name ?? host ?? "").slice(0, 120), site: c.website ?? undefined,
    to, role: ROLE.test(to), person: l.person && typeof l.person === "object" ? { name: String(l.person.name ?? "").slice(0, 80), role: String(l.person.role ?? "").slice(0, 80) } : undefined,
    sameDomain: !!host && (domainOf(to) === host || domainOf(to).endsWith(`.${host}`)),
  });
}

// Follow-ups: the last email of each address, when no reply came and the wait is over.
const last = new Map();
for (const s of h.sent) last.set(s.to, s);
const followUps = [], unread = repliesUnread(h);
let held = 0;
for (const [to, s] of last) {
  const next = Number(s.step ?? 1) + 1;
  if (!FOLLOW_UP_DAYS[next] || h.stops.has(to) || answered.has(to) || daysSince(s.at) < FOLLOW_UP_DAYS[next]) continue;
  if (unread) { held++; continue; }
  const first = h.sent.find(x => x.to === to && Number(x.step ?? 1) === 1);
  followUps.push({ lead: s.lead, company: s.company, to, step: next, subject: first?.subject ?? s.subject, inReplyTo: s.messageId, references: h.sent.filter(x => x.to === to).map(x => x.messageId).filter(Boolean), firstSent: first?.at ?? s.at });
  if (followUps.length >= MAX_FOLLOW_UPS) break;
}

writeJson(join(out, "todo.json"), { at: new Date().toISOString(), fresh, followUps, left, ...(held ? { held: { followUps: held, why: unread.en } } : {}) });
const wait = held ? {
  en: `${held} follow-up${held === 1 ? "" : "s"} held back: ${unread.en}`, fr: `${held} relance${held > 1 ? "s" : ""} en attente : ${unread.fr}`,
} : null;
if (!fresh.length && !followUps.length) fail(`Nothing to write today: no new company with a checked address${left.length ? ` (${left.length} left aside)` : ""}, and ${wait?.en ?? "no follow-up due"}.`, `Rien à écrire aujourd'hui : aucune nouvelle entreprise avec une adresse vérifiée${left.length ? ` (${left.length} laissées de côté)` : ""}, et ${wait?.fr ?? "aucune relance à faire"}.`);
done(`${fresh.length} new address${fresh.length === 1 ? "" : "es"}, ${followUps.length} follow-up${followUps.length === 1 ? "" : "s"} due, ${left.length} left aside${wait ? `, ${wait.en}` : ""}`, `${fresh.length} ${fresh.length > 1 ? "nouvelles adresses" : "nouvelle adresse"}, ${followUps.length} relance${followUps.length > 1 ? "s" : ""} à faire, ${left.length} laissée${left.length > 1 ? "s" : ""} de côté${wait ? `, ${wait.fr}` : ""}`);
