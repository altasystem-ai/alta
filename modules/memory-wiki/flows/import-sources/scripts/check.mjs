// Places the new names in the memory from what the agent proposed: names of one thing become one entity, a name the
// agent is not sure of becomes a question kept for the owner (answered before: its answer is applied, and it is not
// asked again), and every other new name becomes an entity of its own. The names of a question stay out of the pages
// until it is answered; everything else goes on. Then lists the pages whose synthesis an agent writes in this run.
import { join } from "node:path";
import {
  KINDS, done, emit, entities, entityId, folder, line, locked, memoryHome, norm, planPages, questions, readJsonOr, rules, saveEntities, saveQuestions, sha, spaceOf, step, writeJson,
} from "./lib.mjs";
import { applyAnswer, questionKey } from "./answers.mjs";

const input = step();
const out = folder(input.writes.pages);
const home = memoryHome(input);
const names = readJsonOr(join(input.reads.mentions, "all-names.json"), { names: [] }).names ?? [];
const proposal = readJsonOr(join(input.reads.resolved ?? "", "resolution.json"), {});
const byKey = new Map(names.map(n => [n.key, n]));

const result = await locked(home, () => {
  const all = entities(home), taken = new Set(), past = rules(home), pending = questions(home);
  const wrong = [];
  let grouped = 0, asked = 0, applied = 0;

  // A question first: its names are held, whatever a group says of them.
  for (const q of Array.isArray(proposal.questions) ? proposal.questions : []) {
    const kind = q?.kind === "split" ? "split" : q?.kind === "merge" ? "merge" : undefined;
    const keys = (kind === "split" ? [q.name] : Array.isArray(q?.names) ? q.names : []).map(norm).filter(k => byKey.has(k) && !taken.has(k));
    if (!kind || typeof q.statement !== "string" || !q.statement.trim() || keys.length < (kind === "merge" ? 2 : 1)) { wrong.push(`a question was left out: ${line(q?.statement, 80)}`); continue; }
    const senses = kind === "split" ? (Array.isArray(q.senses) ? q.senses : []).filter(s => typeof s?.title === "string" && s.title.trim() && KINDS.includes(s.kind)).slice(0, 6)
      .map(s => ({ title: line(s.title, 80), kind: s.kind, about: line(s.about, 240), sources: (Array.isArray(s.sources) ? s.sources : []).filter(x => typeof x === "string").slice(0, 400) })) : undefined;
    if (kind === "split" && senses.length < 2) { wrong.push(`a split with fewer than two senses was left out: ${line(q.statement, 80)}`); continue; }
    const question = { id: `q-${sha(questionKey(kind, keys)).slice(0, 10)}`, key: questionKey(kind, keys), kind, statement: line(q.statement, 200), why: line(q.why, 600), names: keys,
      written: Object.fromEntries(keys.map(k => [k, { name: byKey.get(k).name, kind: byKey.get(k).kind }])),
      ...(kind === "merge" ? { title: line(q.title, 80) || byKey.get(keys[0]).name, as: KINDS.includes(q.as) ? q.as : byKey.get(keys[0]).kind } : { senses }), at: new Date().toISOString() };
    keys.forEach(k => taken.add(k));
    const rule = past.find(r => r.key === question.key);
    if (rule) { applyAnswer(home, all, question, rule.decision); applied++; }
    else if (!pending.some(p => p.key === question.key)) { pending.push(question); asked++; }
  }

  for (const g of Array.isArray(proposal.entities) ? proposal.entities : []) {
    const keys = (Array.isArray(g?.names) ? g.names : []).map(norm).filter(k => byKey.has(k) && !taken.has(k));
    if (!keys.length) continue;
    const into = typeof g.into === "string" && Object.hasOwn(all, g.into) ? all[g.into] : undefined;
    if (!into && (typeof g.title !== "string" || !g.title.trim() || !KINDS.includes(g.kind))) { wrong.push(`a group with no title or kind was left out: ${keys[0]}`); continue; }
    const e = into ?? (all[entityId(all, g.title)] = { id: entityId(all, g.title), kind: g.kind, title: line(g.title, 80), about: line(g.about, 240), names: [] });
    e.names = [...new Set([...e.names, ...keys, norm(e.title)])];
    keys.forEach(k => taken.add(k));
    grouped++;
  }

  // Every other new name is a thing of its own, written as it is most often written.
  let alone = 0;
  for (const n of names) {
    if (taken.has(n.key)) continue;
    const id = entityId(all, n.name);
    all[id] = { id, kind: n.kind, title: n.name, about: "", names: [n.key] };
    alone++;
  }
  saveEntities(home, all);
  saveQuestions(home, pending);
  return { grouped, alone, asked, applied, waiting: pending.length, wrong };
});

const plan = planPages(home, out);
writeJson(join(out, "check.json"), { ...result, pages: plan });

// The questions are asked by the flow answer-questions, which starts on this event: this run does not wait for them.
let said = "";
if (result.asked > 0) {
  const e = await emit("chart.memory-wiki.questions.asked", { count: result.waiting }, { space: input.space ? spaceOf(input) : undefined });
  said = e.ok ? "" : ` (the questions were not announced: ${e.error})`;
}
done(`${result.grouped + result.alone} new entities, ${result.asked} new questions${result.applied ? `, ${result.applied} answered before` : ""}, ${plan.items} pages to write${plan.waiting ? `, ${plan.waiting} wait for the next run` : ""}${said}`);
