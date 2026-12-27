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
const written = readJson(fileIn(input.reads.written, "written.json") ?? fail("written/written.json is missing: the step write writes it."));
const todo = readJson(fileIn(input.reads.todo, "todo.json") ?? fail("todo/todo.json is missing: the step check writes it."));
const sender = written.sender ?? {}, who = senderOf(sender);
if (!who.from) fail("The sender's address is missing or not an address: complete the block sender.");
if (!who.postal) fail("The company's postal address is missing: complete the block sender (it goes at the foot of every email).");

const items = [], emails = [], left = [], taken = new Set();
for (const e of Array.isArray(written.emails) ? written.emails : []) {
  const m = emailOf(e, todo, who);
  const why = m.why ?? (taken.has(m.to) ? "a second email to the same address" : items.length >= 50 ? "50 emails at most" : null);
  if (why) { left.push({ to: m.to ?? undefined, why }); continue; }
  taken.add(m.to);
  const id = `e${items.length + 1}`, t = m.follow ?? m.first;
  items.push({ id, title: `${oneLine(t.company || m.to).slice(0, 90)} · ${m.follow ? `follow-up ${m.follow.step}` : "first email"}`, file: `${id}.txt` });
  emails.push({ id, to: m.to, step: m.follow ? m.follow.step : 1, subject: m.subject, body: m.body });
  writeFileSync(join(out, `${id}.txt`), `From: ${who.from}\nTo: ${m.to}\nSubject: ${m.subject}\n\n${m.text}\n`);
}
if (!items.length) fail(`No email to show${left.length ? `: ${left[0].why}` : ": the step write wrote none"}.`);
writeJson(join(out, "items.json"), { items });
writeJson(join(out, "drafts.json"), { sender, emails, left });
done(`${items.length} email${items.length === 1 ? "" : "s"} to read${left.length ? `, ${left.length} left out (${left[0].why})` : ""}`);
