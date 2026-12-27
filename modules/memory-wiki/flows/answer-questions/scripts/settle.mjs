// Applies the owner's answers: a statement kept is a yes, a statement left is a no. Each answer is kept as a rule, so
// the same question is never asked again, and what the owner wrote beside the answers is kept as a note the agents
// read at the next imports. Then lists the pages the answers made or changed, for their synthesis.
import { join } from "node:path";
import { applyAnswer } from "./answers.mjs";
import { done, entities, folder, locked, memoryHome, now, planPages, questions, readJsonOr, rules, saveEntities, saveQuestions, saveRules, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.held);
const home = memoryHome(input);
const asked = new Set((readJsonOr(join(input.reads.questions, "items.json"), { items: [] }).items ?? []).map(i => i.id));
const answer = readJsonOr(join(input.reads.answers, "picked.json"), { picked: [], left: [] });
const yes = new Set((answer.picked ?? []).map(p => p.id));

const r = await locked(home, () => {
  const all = entities(home), past = rules(home), waiting = questions(home), changed = new Set();
  let said = 0;
  for (const q of waiting.filter(q => asked.has(q.id))) {
    const decision = yes.has(q.id) ? "yes" : "no";
    for (const id of applyAnswer(home, all, q, decision)) changed.add(id);
    past.push({ key: q.key, kind: q.kind, statement: q.statement, decision, at: now() });
    said++;
  }
  saveEntities(home, all);
  saveRules(home, past);
  saveQuestions(home, waiting.filter(q => !asked.has(q.id)));
  const comment = typeof answer.comment === "string" ? answer.comment.trim() : "";
  if (comment) {
    const notes = readJsonOr(join(home, "state/notes.json"), { notes: [] }).notes ?? [];
    writeJson(join(home, "state/notes.json"), { notes: [...notes, { at: now(), text: comment.slice(0, 2000) }].slice(-50) });
  }
  return { said, yes: [...yes].filter(id => asked.has(id)).length, changed };
});
const plan = planPages(home, out, r.changed);
writeJson(join(out, "settled.json"), { answered: r.said, yes: r.yes, entities: [...r.changed], pages: plan });
done(`${r.said} answers kept (${r.yes} yes), ${plan.items} pages to write`, `${r.said} réponses gardées (${r.yes} oui), ${plan.items} pages à écrire`);
