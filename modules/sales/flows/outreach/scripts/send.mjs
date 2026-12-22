// Sends the emails the owner kept, and only those: each to an address the step check accepted today (a new one, or a
// follow-up that is due), from the sender's address, through its provider's mail server, in plain text. The footer is
// added here, never left to the agent: the sender's name and company, the company's postal address, and one line to
// stop (a reply with "stop" ends every email to that address). A List-Unsubscribe header points to the same mailbox.
// At most the sender's daily number of first emails (40 at most), counted from the emails this space sent today;
// follow-ups count apart (40 at most). The owner may choose days after the check: what came since (a stop, a bounce, an
// answer, an email of another run) is read again here. Writes `sent` (sent.json) after each email, so the step run again
// goes on from there and nobody receives the same email twice.
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { address, domainOf, done, fail, fileIn, folder, history, localDay, readJson, step, tryJson, writeJson } from "./lib.mjs";
import { HOSTS, Smtp } from "./smtp.mjs";

export const MAX_PER_DAY = 40;
export const MAX_BODY = 1500;
const STOP = {
  en: "Not the right moment? A reply with \"stop\" and no other email will come.",
  fr: "Pas le bon moment ? Une réponse avec « stop » et aucun autre email ne suivra.",
};

const input = step();
const out = folder(input.writes.sent);
const drafts = readJson(fileIn(input.reads.drafts, "drafts.json") ?? fail("drafts/drafts.json is missing: the step write writes it."));
const todo = readJson(fileIn(input.reads.todo, "todo.json") ?? fail("todo/todo.json is missing: the step check writes it."));
const picked = new Set((readJson(fileIn(input.reads.kept, "picked.json") ?? fail("kept/picked.json is missing: the owner's pick.")).picked ?? []).map(x => x?.id));

const sender = drafts.sender ?? {};
const from = address(sender.address);
const host = String(sender.host ?? "").trim().toLowerCase();
if (!from) fail("The sender's address is missing or not an address: complete the block sender.");
if (!HOSTS[host] && !(process.env.ALTA_SANDBOX === "1" && process.env.ALTA_SALES_SMTP_FAKE)) fail(`The mail server ${host || "(none)"} is not one this flow may use: ${Object.keys(HOSTS).join(", ")}.`);
const pass = process.env.SMTP_PASSWORD;
if (!pass) fail("The secret SMTP_PASSWORD is not set: add the app password of the sending address where the flows' secrets are kept.");
const lang = sender.language === "fr" ? "fr" : "en";
const oneLine = s => String(s ?? "").replace(/[\r\n]+/g, " ").trim();
const name = oneLine(sender.name).slice(0, 80);
const company = oneLine(sender.company).slice(0, 80);
const postal = oneLine(sender.postal).slice(0, 200);
if (!postal) fail("The company's postal address is missing: complete the block sender (it goes at the foot of every email).");

// What check accepted today: the only addresses that may be written to, with the follow-up they are due.
const fresh = new Map((todo.fresh ?? []).map(t => [t.to, t]));
const due = new Map((todo.followUps ?? []).map(t => [t.to, t]));
const h = history(input.dir, { space: input.space });
const sentFile = join(out, "sent.json");
// The emails this run sent before it was cut short.
const sent = tryJson(sentFile)?.sent ?? [], refused = [];
const before = new Set(sent.map(s => s.id));
const written = new Map(h.sent.map(s => [s.to, Number(s.step ?? 1)]));
for (const s of sent) written.set(s.to, Number(s.step ?? 1));
const answered = new Set(h.replies.map(r => r.from));
const today = localDay(Date.now());
const sentToday = [...h.sent, ...sent].filter(s => localDay(s.at) === today);
let firstLeft = Math.min(MAX_PER_DAY, Math.max(0, Number(sender.perDay) || 20)) - sentToday.filter(s => Number(s.step ?? 1) === 1).length;
let followLeft = MAX_PER_DAY - sentToday.filter(s => Number(s.step ?? 1) > 1).length;

const encodeWord = s => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s).toString("base64")}?=`);
const keep = () => writeJson(sentFile, { at: new Date().toISOString(), from, sent, refused });
let smtp = null;
for (const e of (drafts.emails ?? []).filter(x => picked.has(x?.id) && !before.has(x.id))) {
  const to = address(e.to);
  const follow = to && due.get(to);
  const first = to && fresh.get(to);
  const subject = oneLine(follow ? `Re: ${String(follow.subject ?? "").replace(/^re:\s*/i, "")}` : e.subject).slice(0, 140);
  const body = String(e.body ?? "").trim();
  const why = !to ? "not an address"
    : !first && !follow ? "an address the step check did not accept today"
    : h.stops.has(to) ? "asked to stop or bounced"
    : follow && answered.has(to) ? "answered since the check"
    : (written.get(to) ?? 0) >= (follow ? Number(follow.step) : 1) ? "already written to"
    : !subject ? "no subject"
    : !body || body.length > MAX_BODY ? `a body of 1 to ${MAX_BODY} characters`
    : first && firstLeft <= 0 ? "the daily number of first emails is reached"
    : follow && followLeft <= 0 ? "the daily number of follow-ups is reached"
    : null;
  if (why) { refused.push({ id: e.id, to: to ?? undefined, why }); continue; }
  const messageId = `<${randomUUID()}@${domainOf(from)}>`;
  const foot = [`--`, [name, company].filter(Boolean).join(", "), postal, "", STOP[lang]].join("\n");
  const head = [
    `From: ${encodeWord(name || from)} <${from}>`, `To: <${to}>`, `Subject: ${encodeWord(subject)}`, `Date: ${new Date().toUTCString().replace("GMT", "+0000")}`,
    `Message-ID: ${messageId}`, "MIME-Version: 1.0", "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: 8bit",
    `List-Unsubscribe: <mailto:${from}?subject=stop>`,
    ...(follow ? [`In-Reply-To: ${follow.inReplyTo}`, `References: ${(follow.references ?? []).join(" ")}`] : []),
  ];
  const t = follow ?? first;
  const entry = { id: e.id, to, lead: t.lead, company: t.company, step: follow ? follow.step : 1, subject, messageId };
  const wrote = more => {
    sent.push({ ...entry, at: new Date().toISOString(), ...more });
    written.set(to, entry.step);
    if (follow) followLeft--; else firstLeft--;
    keep();
  };
  try {
    if (!smtp) { smtp = new Smtp({ host, user: from, pass, name: domainOf(from) }); await smtp.open(); }
    const queued = await smtp.send(from, to, `${head.join("\n")}\n\n${body}\n\n${foot}\n`);
    wrote({ queued: String(queued).slice(0, 120) });
  } catch (err) {
    const msg = String(err?.message ?? err).split(pass).join("•••").slice(0, 200);
    // The whole email went and no answer came: it may have left, so it is never sent a second time.
    if (err?.unanswered) wrote({ unsure: msg });
    else refused.push({ id: e.id, to, why: msg });
    if (!sent.length && /^\S+ answered 5(30|35)|connect|timeout|closed|not a mail server/i.test(msg)) { keep(); fail(`The mailbox could not be used: ${msg}`); }
    if (smtp) { await smtp.close(); smtp = null; }
  }
}
if (smtp) await smtp.close();
keep();
done(`${sent.length} email${sent.length === 1 ? "" : "s"} sent${refused.length ? `, ${refused.length} not sent` : ""}`);
