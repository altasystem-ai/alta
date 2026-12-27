// Chooses the claims shown to the owner: none the owner already settled; first what is kept as the owner's own
// decisions, commitments and preferences, then what the second reading disputed, then the rest. Inside each group the
// order is the order of the claims' ids (a hash): a fair sample, the same at each run until answers change it.
import { join } from "node:path";
import { claimFiles, done, fail, folder, itemId, languageOf, line, memoryHome, ownerDecision, sources, step, writeJson, writeText } from "./lib.mjs";

const input = step();
const out = folder(input.writes.shown);
const home = memoryHome(input);
const lang = languageOf(input);
const count = { c10: 10, c20: 20, c40: 40 }[input.inputs?.count] ?? 20;

const W = {
  en: { owner: "Attributed to the owner, in the owner's words", person: n => `Attributed to ${n}`, voice: v => `Said by the voice ${v}, whose name is not known`, unknown: "Said by a voice or a text whose author is not known",
    assistant: "Understood by an AI from the source: nobody said it in these words", accepted: "Proposed by an AI, accepted by the owner in these words", quote: "The words", source: "Source", kind: "Kept as",
    kinds: { decision: "a decision", commitment: "a commitment", preference: "a preference", belief: "an opinion", fact: "a fact", event: "an event", idea: "an idea" },
    second: { agreed: "A second AI read the source again and agrees.", disputed: "A second AI read the source again and disputes it" },
    third: { agreed: "Two AIs did not agree on it; a third read the source again and keeps it: the source says it.", disputed: "Two AIs did not agree on it; a third read the source again and rejects it: the source does not say it" }, other: "Another wording was proposed" },
  fr: { owner: "Attribué au propriétaire, avec ses mots", person: n => `Attribué à ${n}`, voice: v => `Dit par la voix ${v}, dont le nom n'est pas connu`, unknown: "Dit par une voix ou un texte dont l'auteur n'est pas connu",
    assistant: "Compris par une IA à partir de la source : personne ne l'a dit avec ces mots", accepted: "Proposé par une IA, accepté par le propriétaire avec ces mots", quote: "Les mots", source: "Source", kind: "Gardé comme",
    kinds: { decision: "une décision", commitment: "un engagement", preference: "une préférence", belief: "un avis", fact: "un fait", event: "un événement", idea: "une idée" },
    second: { agreed: "Une seconde IA a relu la source et est d'accord.", disputed: "Une seconde IA a relu la source et le conteste" },
    third: { agreed: "Deux IA n'étaient pas d'accord ; une troisième a relu la source et le garde : la source le dit.", disputed: "Deux IA n'étaient pas d'accord ; une troisième a relu la source et le rejette : la source ne le dit pas" }, other: "Une autre formulation a été proposée" },
}[lang];

const open = [];
for (const f of claimFiles(home)) for (const c of f.claims) if (c.review !== "confirmed" && c.review !== "refuted") open.push(c);
if (!open.length) fail("No claim waits for the owner's word.", "Aucune affirmation n'attend l'avis du propriétaire.");
// First the owner's own decisions, then what the readings did not settle cleanly (disputed, rejected, or kept by a
// third reading that proposed other words), then the rest.
const rank = c => (ownerDecision(c) ? 0 : c.review === "disputed" || c.review === "rejected" || (c.proposed && (c.reviews ?? []).at(-1)?.as === "third") ? 1 : 2);
open.sort((a, b) => rank(a) - rank(b) || a.id.localeCompare(b.id));

const colon = lang === "fr" ? " :" : ":";
const records = new Map(sources(home).map(s => [s.id, s]));
const who = c => (c.speaker === "owner" ? W.owner : c.speaker === "person" && c.person ? W.person(c.person) : c.speaker === "assistant" ? (c.accepts ? W.accepted : W.assistant) : c.voice ? W.voice(c.voice) : W.unknown);
const items = [], claims = {};
for (const c of open.slice(0, count)) {
  const s = records.get(c.source);
  const last = (c.reviews ?? []).filter(r => r.by !== "owner").at(-1);
  const lines = [`# ${line(c.text, 300)}`, "", `${who(c)}.`, "", `${W.kind} ${W.kinds[c.kind] ?? c.kind}.`, ""];
  if (c.quote) lines.push(`${W.quote}${colon}`, "", `> ${line(c.quote, 600)}`, "");
  if (c.accepts?.quote) lines.push(`> ${line(c.accepts.quote, 300)}`, "");
  const said = last?.as === "third" ? W.third : W.second;
  if (last) lines.push(last.verdict === "agreed" ? said.agreed : `${said.disputed}${last.note ? `${colon} ${line(last.note, 300)}` : "."}`, "");
  if (c.proposed?.text) lines.push(`${W.other}${colon} ${line(c.proposed.text, 300)}`, "");
  lines.push(`${W.source}${colon} ${line(s?.title ?? c.source, 120)}${c.date ?? s?.created ? `, ${c.date ?? s.created}` : ""}`);
  const id = itemId(`c-${c.id}`);
  writeText(join(out, `${id}.md`), `${lines.join("\n").trim()}\n`);
  items.push({ id, title: line(c.text, 120), file: `${id}.md` });
  claims[id] = { claim: c.id, source: c.source };
}
writeJson(join(out, "items.json"), { items });
// An item to choose holds its id, its title and its file, nothing else (alta.flow, `ask: "pick"`): which claim it is stays beside.
writeJson(join(out, "claims.json"), claims);
done(`${items.length} claims shown${open.length > items.length ? `, ${open.length - items.length} more wait` : ""}`, `${items.length} affirmations montrées${open.length > items.length ? `, ${open.length - items.length} de plus attendent` : ""}`);
