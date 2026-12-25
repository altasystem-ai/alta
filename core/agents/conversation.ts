// The words of the conversation that makes an agent (docs/standards/alta-agent-draft-0.1.md §3): what the agent that
// holds it is told, and what it reads once Alta has checked its draft. Pure.

import { goalContext, SAME_ADDRESS } from "../sessions/goal";
import { CAN, CUT, DAYS, isWritten, LIMITS, type AgentDraft } from "./draft";
import { closest, type Entry } from "./match";

/** What exists on the machine, however much: the conversation is told the few closest to the owner's words. */
export interface Listed { agents: (Entry & { title: string })[]; skills: Entry[] }

export const ABOUT = `Learn, one after the other, and only what is not known yet:

1. What the agent must do. Once it is said, compare it with the agents ready to use: Alta gives you the closest ones with each message of the owner. When the main job of one of them is what the owner asks for, say so in one sentence, with its name, and ask whether to start from it. A shared word or theme is not enough: most requests have none. Then say that none does this, and go on with a new agent.
2. Whether it does things on its own, regularly, or only answers. Never propose an hour or a reminder nobody asked for. When it does: which ones, then the day and the hour of each, then where its messages go (the channel of the owner, or Alta).
3. Whether it needs know-how (skills). Alta gives you the closest of those it has with each message of the owner. When something is missing, or the owner wants more, there are four ways, and the owner picks: made from the books, videos and articles of a person or on a subject; looked for on the internet; one Alta has; written here together.
   - From books and videos: whose or on what, and what it is for. It is made apart, which takes a while: the agent is created without waiting. Where the books are is chosen beside this conversation: a file, Alta Library or a folder of the computer. Never ask for a list of titles, and never name a book yourself.
   - On the internet: write \`search\` in the draft, two words in English. Alta answers with those it has itself, then with what it found, who made it, what it holds and what its check says. Tell the owner about the one or two that fit, then put the id of the chosen one in \`skills\`. One that Alta sets aside is never offered.
   - Written together: ask what it must know, then write it.
4. Whether it needs the internet or to write files, only when its work calls for it.

How it speaks and what it must avoid come from what the owner says; propose a sensible default without asking. No model, account or technical word: Alta knows them. Name only an agent or a skill that Alta gave you in this conversation.`;

/** What the draft holds and how it is written. */
export const FORM = [
  "The draft is one JSON object, the whole of it each time:",
  JSON.stringify({
    name: "<its name, as the owner would call it, never an id>", emoji: "<one emoji>", role: "<what it is for, one sentence>",
    from: "<the id of an agent of the list it starts from; leave out for a new one>",
    how: "<how it works, how it speaks, what it never does: the text it will read>",
    tasks: [{ title: "<short>", at: "07:00", days: ["monday"], do: "<what to do and what to write>" }],
    skills: ["<an id of the list>", { name: "<name>", about: "<when to use it>", text: "<the know-how>" }, { from: "sources", subject: "<what to learn, a few words>", person: "<whose teaching; leave out when no one is named>", purpose: "<what it is for>" }],
    search: "<two words in English to look for among the skills Alta has and the public ones, only when it needs a skill you were not given>",
    can: [`<${Object.keys(CAN).join(" or ")}, only when its work calls for it>`], deliver: "<channel or alta, only with tasks>",
  }, null, 1),
  `name, role and how are needed (name: ${LIMITS.name} characters, how: ${LIMITS.how}); leave out every other field the owner said nothing about. days: ${DAYS.join(", ")}; leave it out for every day. deliver: "channel" (the owner's messaging app) or "alta" (read in Alta). An agent that starts from another one has all its skills: \`skills\` holds only what is added, \`without\` the ids of those to leave out.`,
  "Write name, role, how, title and do in the language the owner writes to you in: the agent will write in that one.",
].join("\n\n");

/** What follows a draft that is kept. */
export const THEN = "In one or two sentences, without repeating the draft, which the owner sees beside the conversation: when the draft starts from an agent that is ready to use and the owner has not agreed to it yet, name it and ask; else ask the next thing that is not known; or, once nothing is missing, say that everything is there and that the button beside the conversation creates the agent. You never create it yourself, and you name no agent, skill, book or person that the owner or Alta did not name.";

/** What opens the conversation: the purpose, what to learn, the draft. */
export const openingContext = (a: { file: string; language?: string }): string => goalContext({
  purpose: "The owner of this machine wants a new agent. You make it with them, in this conversation: you ask, you write a draft, Alta checks it and shows it beside the conversation.",
  about: ABOUT,
  first: "Your first message asks what this new agent must do, in one short sentence, and says that a few words are enough.",
  asks: "Then one short question at a time. Write the draft as soon as you know what the agent must do, and again after each answer: the owner sees it fill in.",
  unanswered: "Nothing is made until the owner presses the button that creates it.",
  draft: a.file, form: FORM, then: `Once Alta says that it is kept: ${THEN[0].toLowerCase()}${THEN.slice(1)}`,
  language: a.language,
});

/** The characters a draft may take in what the agent is given: its context has a limit, and a skill may be a long text. */
export const KEPT_MAX = 6000;
/** Is this draft too long to be given whole? */
export const isLong = (d: AgentDraft): boolean => JSON.stringify(d).length > KEPT_MAX;
/** The draft with its long texts cut, each to the same length. */
function cut(d: AgentDraft): AgentDraft {
  for (let max = 1000; ; max = Math.floor(max / 2)) {
    const short = (s: string) => (s.length > max ? `${s.slice(0, max)} ${CUT}` : s);
    const c = { ...d, how: short(d.how), ...(d.tasks ? { tasks: d.tasks.map(t => ({ ...t, do: short(t.do) })) } : {}), ...(d.skills ? { skills: d.skills.map(s => (isWritten(s) ? { ...s, text: short(s.text) } : s)) } : {}) };
    if (!isLong(c) || max < 20) return c;
  }
}
/** What is kept, in words the agent compares with what the owner asked for. `whole`: the file a long one is read in. */
export const keptText = (d: AgentDraft | null, whole: string): string =>
  (!d ? "Nothing is kept yet." : !isLong(d) ? `Kept now, all of it: ${JSON.stringify(d)}`
    : `Kept now, its long texts cut here: ${JSON.stringify(cut(d))}\nThe whole of it is in ${whole}: read that file before you write the draft again, so that no text is lost.`);

const short = (s: string, max: number) => { const l = s.replace(/\s+/g, " ").trim(); return l.length > max ? `${l.slice(0, max - 1)}…` : l; };
export const skillLine = (s: Entry): string => `- ${short(s.id, 120)}: ${short(s.summary, 160)}`;
const agentLine = (a: Listed["agents"][number]): string => `- ${a.id}: ${short(a.title, 60)}. ${short(a.summary, 200)}`;
/** How many are told with a message of the owner, and the characters the other agents' names may take. */
const AGENTS = 8, SKILLS = 10, NAMES = 2500;
/** The other agents by their name alone: words miss what a meaning would find. */
function othersOf(agents: Listed["agents"], told: Listed["agents"]): string {
  const names: string[] = [];
  let left = NAMES;
  for (const a of agents) if (!told.includes(a)) { const n = `${a.id} (${short(a.title, 60)})`; if ((left -= n.length + 2) < 0) break; names.push(n); }
  return names.join(", ");
}

/**
 * What the agent is given with each later text of the owner: what is kept, and what to do before it answers. A small model
 * forgets by then what opened the conversation, so what matters is said again, with the agents until the first draft, and
 * the skills closest to these words. Its length has a bound, whatever the catalog holds.
 */
export function draftReminder(a: { file: string; whole: string; draft: AgentDraft | null; said: string } & Listed): string {
  const about = `${a.said} ${a.draft ? `${a.draft.name} ${a.draft.role}` : ""}`;
  const agents = a.draft ? [] : closest(a.agents, about, AGENTS), others = a.draft ? "" : othersOf(a.agents, agents), skills = closest(a.skills, about, SKILLS);
  return [
    keptText(a.draft, a.whole),
    `Before you write to the owner: when these words say anything about the agent they want, write the whole draft with your file tool (\`write\` or its like) to ${a.file}, with what is known so far. Never show the draft in your answer: the owner sees it beside the conversation. Only once the file is written, end with two or three words in their language: Alta checks it at once. ${SAME_ADDRESS}`,
    ...(agents.length || others ? [["First compare what they want with the agents ready to use. When the main job of one of them is that, put its id in `from`; else leave `from` out.",
      ...agents.map(agentLine), ...(others ? [`${agents.length ? "The others" : "They are"}, by their names: ${others}.`] : [])].join("\n")] : []),
    ...(skills.length ? [`The skills Alta has that share a word with this. Name one only when it teaches what this agent must know:\n${skills.map(skillLine).join("\n")}`] : []),
  ].join("\n\n");
}

/** An answer this short announces a draft and asks nothing. */
const ANNOUNCES = 40;
/** What the agent is given when it wrote no draft and the owner is left with nothing: no draft yet, or an answer that only announces one. */
export const missingDraft = (a: { file: string; draft: AgentDraft | null; answer: string }): string | undefined =>
  (a.draft && a.answer.trim().length > ANNOUNCES ? undefined
    : `There is no draft: the file ${a.file} was not written, so nothing changed. Call your file tool (\`write\` or its like) now and write the whole draft in it, as one JSON object, from what the owner said. If they said nothing about the agent they want, ask your question again instead.`);
