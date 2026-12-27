// What the owner is asked: one item per email the agent wrote, laid out here from the very text the step send will
// send, so that what is read is what leaves. An email to an address the step check did not accept, or a second one to
// the same address, is left out. Writes `drafts`: items.json (what the pick shows), one text file per email, and
// drafts.json (the sender and the emails laid out), the only emails the step send reads.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { done, fail, fileIn, folder, readJson, step, writeJson } from "./lib.mjs";
import { emailOf, oneLine, senderOf } from "./email.mjs";

const input = step();
const out = folder(input.writes.drafts);
const written = readJson(fileIn(input.reads.written, "written.json") ?? fail("written/written.json is missing: the step write writes it.", "written/written.json manque : c'est l'étape write qui l'écrit."));
const todo = readJson(fileIn(input.reads.todo, "todo.json") ?? fail("todo/todo.json is missing: the step check writes it.", "todo/todo.json manque : c'est l'étape check qui l'écrit."));
const sender = written.sender ?? {}, who = senderOf(sender);
if (!who.from) fail("The sender's address is missing or not an address: complete the block sender.", "L'adresse de l'expéditeur manque ou n'en est pas une : compléter le bloc sender.");
if (!who.postal) fail("The company's postal address is missing: complete the block sender (it goes at the foot of every email).", "L'adresse postale de l'entreprise manque : compléter le bloc sender (elle figure au bas de chaque e-mail).");

const items = [], emails = [], left = [], taken = new Set();
let first;
for (const e of Array.isArray(written.emails) ? written.emails : []) {
  const m = emailOf(e, todo, who);
  const why = m.why ?? (taken.has(m.to) ? { en: "a second email to the same address", fr: "un second e-mail à la même adresse" } : items.length >= 50 ? { en: "50 emails at most", fr: "50 e-mails au plus" } : null);
  if (why) { left.push({ to: m.to ?? undefined, why: why.en }); first ??= why; continue; }
  taken.add(m.to);
  const id = `e${items.length + 1}`, t = m.follow ?? m.first;
  items.push({ id, title: `${oneLine(t.company || m.to).slice(0, 90)} · ${m.follow ? `follow-up ${m.follow.step}` : "first email"}`, file: `${id}.txt` });
  emails.push({ id, to: m.to, step: m.follow ? m.follow.step : 1, subject: m.subject, body: m.body });
  writeFileSync(join(out, `${id}.txt`), `From: ${who.from}\nTo: ${m.to}\nSubject: ${m.subject}\n\n${m.text}\n`);
}
if (!items.length) fail(`No email to show${first ? `: ${first.en}` : ": the step write wrote none"}.`, `Aucun e-mail à montrer${first ? ` : ${first.fr}` : " : l'étape write n'en a écrit aucun"}.`);
writeJson(join(out, "items.json"), { items });
writeJson(join(out, "drafts.json"), { sender, emails, left });
done(`${items.length} email${items.length === 1 ? "" : "s"} to read${first ? `, ${left.length} left out (${first.en})` : ""}`, `${items.length} e-mail${items.length > 1 ? "s" : ""} à lire${first ? `, ${left.length} laissé${left.length > 1 ? "s" : ""} de côté (${first.fr})` : ""}`);
