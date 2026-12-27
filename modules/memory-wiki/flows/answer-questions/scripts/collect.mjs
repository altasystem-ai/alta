// Lists the questions that wait for the owner, as the items of the next step: each is a statement to keep (yes) or to
// leave (no), with a file that says what the sources show. 50 at most at a time; the others are asked at the next run.
import { join } from "node:path";
import { done, fail, folder, memoryHome, questions, sources, step, writeJson, writeText } from "./lib.mjs";

const input = step();
const out = folder(input.writes.questions);
const home = memoryHome(input);
const waiting = questions(home);
if (!waiting.length) fail("No question waits for an answer.", "Aucune question n'attend de réponse.");

const records = new Map(sources(home).map(s => [s.id, s]));
const items = [];
for (const q of waiting.slice(0, 50)) {
  const lines = [`# ${q.statement}`, "", q.why, ""];
  for (const s of q.senses ?? []) {
    const days = (s.sources ?? []).map(id => records.get(id)?.created).filter(Boolean).sort();
    lines.push(`## ${s.title}`, "", s.about || "", "", days.length ? `${days.length} sources, ${days[0]} → ${days.at(-1)}` : "", "");
  }
  if (q.kind === "merge") lines.push(q.names.map(n => `- ${n}`).join("\n"), "");
  writeText(join(out, `${q.id}.md`), `${lines.join("\n").trim()}\n`);
  items.push({ id: q.id, title: q.statement.slice(0, 120), file: `${q.id}.md` });
}
writeJson(join(out, "items.json"), { items });
done(`${items.length} questions${waiting.length > items.length ? `, ${waiting.length - items.length} more at the next run` : ""}`, `${items.length} questions${waiting.length > items.length ? `, ${waiting.length - items.length} de plus à la prochaine exécution` : ""}`);
