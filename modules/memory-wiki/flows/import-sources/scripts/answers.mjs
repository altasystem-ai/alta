// What an answer of the owner does to the memory. A question is a statement the owner says yes or no to:
// - merge, "these names are one thing": yes, one entity holds them all; no, each name is an entity of its own.
// - split, "this name is several things": yes, one entity per sense, each source of the name given to its sense; no,
//   one entity, whose path shows the periods.
// - whose, "this project is the owner's own": yes, the page is the owner's; no, it is not (the person the sources
//   name, when they name one). Only this answer and the owner's own quoted words make a page the owner's.
// The same functions apply an answer given now and an answer kept from before (state/rules.json).
import { assigned, entityId, norm, saveAssigned } from "./lib.mjs";

/** What names a question: its kind and the names it is about, sorted. */
export const questionKey = (kind, keys) => `${kind}\n${[...keys].sort().join("\n")}`;

/**
 * Applies `decision` ("yes" | "no") to `question` in the entities `all` (changed in place); returns the ids of the
 * entities it made or changed. The question carries how each of its names is written and its kind (`written`).
 */
export function applyAnswer(home, all, question, decision) {
  const written = k => question.written?.[k]?.name ?? k;
  const kindOf = k => question.written?.[k]?.kind ?? "idea";
  const make = (title, kind, about, names) => { const id = entityId(all, title); all[id] = { id, kind, title, about: about ?? "", names: [...new Set(names)] }; return id; };
  if (question.kind === "whose") {
    const e = all[question.entity];
    if (!e) return [];
    // Yes: the owner's own. No: not the owner's; the name the sources give, when they give one, says whose.
    e.whose = decision === "yes" ? { is: "owner", by: "owner" } : question.person ? { is: "person", person: question.person, by: "owner" } : { is: "other", by: "owner" };
    return [e.id];
  }
  if (question.kind === "merge") {
    if (decision === "yes") return [make(question.title ?? written(question.names[0]), question.as ?? kindOf(question.names[0]), "", question.names)];
    return question.names.map(k => make(written(k), kindOf(k), "", [k]));
  }
  const name = question.names[0];
  if (decision !== "yes") return [make(written(name), question.senses?.[0]?.kind ?? kindOf(name), "", [name])];
  const given = assigned(home), ids = [];
  question.senses.forEach((s, i) => {
    // The name alone leads to the last sense, the one in use now; each source the agent placed keeps its own sense.
    const id = make(s.title, s.kind, s.about, i === question.senses.length - 1 ? [name] : []);
    if (norm(s.title) && norm(s.title) !== name) all[id].names.push(norm(s.title));
    for (const source of s.sources ?? []) given[`${source}\n${name}`] = id;
    ids.push(id);
  });
  saveAssigned(home, given);
  return ids;
}
