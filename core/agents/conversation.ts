// The words of the conversation that makes an agent (docs/standards/alta-agent-draft-0.1.md §3): what the agent that
// holds it is told, and what it reads once Alta has checked its draft. Pure.

import { goalContext } from "../sessions/goal";
import { CAN, DAYS, LIMITS, type AgentDraft } from "./draft";

/** What exists on the machine, as the conversation is told it. */
export interface Listed { agents: { id: string; title: string; summary: string }[]; skills: { id: string; summary: string }[] }

export const ABOUT = (l: Listed): string => `Learn, one after the other, and only what is not known yet:

1. What the agent must do. Once it is said, compare it with the agents ready to use, listed below. When the main job of one of them is what the owner asks for, say so in one sentence, with its name, and ask whether to start from it. A shared word or theme is not enough: most requests have none. Then say that none does this, and go on with a new agent.
2. Whether it does things on its own, regularly, or only answers. Never propose an hour or a reminder nobody asked for. When it does: which ones, then the day and the hour of each, then where its messages go (the channel of the owner, or Alta).
3. Whether it needs know-how (skills). The skills Alta has are listed below. When something is missing, or the owner wants more, there are four ways, and the owner picks: made from the books, videos and articles of a person or on a subject; looked for on the internet; one Alta has; written here together.
   - From books and videos: whose or on what, and what it is for. It is made apart, which takes a while: the agent is created without waiting. Where the books are is chosen beside this conversation: a file, Alta Library or a folder of the computer. Never ask for a list of titles, and never name a book yourself.
   - On the internet: write \`search\` in the draft, two words in English. Alta answers with what it found, who made it, what it holds and what its check says. Tell the owner about the one or two that fit, then put the id of the chosen one in \`skills\`. One that Alta sets aside is never offered.
   - Written together: ask what it must know, then write it.
4. Whether it needs the internet or to write files, only when its work calls for it.

How it speaks and what it must avoid come from what the owner says; propose a sensible default without asking. No model, account or technical word: Alta knows them.

The agents ready to use:
${l.agents.map(a => `- ${a.id}: ${a.title}. ${a.summary}`).join("\n")}
Only these exist. None of them may fit: then leave \`from\` out.

The skills Alta has:
${l.skills.map(s => `- ${s.id}: ${s.summary}`).join("\n")}
Only these are here. A shared word is not enough: name one only when it teaches what this agent must know.`;

/** What the draft holds and how it is written. */
export const FORM = [
  "The draft is one JSON object, the whole of it each time:",
  JSON.stringify({
    name: "<its name, as the owner would call it, never an id>", emoji: "<one emoji>", role: "<what it is for, one sentence>",
    from: "<the id of an agent of the list it starts from; leave out for a new one>",
    how: "<how it works, how it speaks, what it never does: the text it will read>",
    tasks: [{ title: "<short>", at: "07:00", days: ["monday"], do: "<what to do and what to write>" }],
    skills: ["<an id of the list>", { name: "<name>", about: "<when to use it>", text: "<the know-how>" }, { from: "sources", subject: "<what to learn, a few words>", person: "<whose teaching; leave out when no one is named>", purpose: "<what it is for>" }],
    search: "<words to look for among the public skills, only when the owner wants one from the internet>",
    can: [`<${Object.keys(CAN).join(" or ")}, only when its work calls for it>`], deliver: "<channel or alta, only with tasks>",
  }, null, 1),
  `name, role and how are needed (name: ${LIMITS.name} characters, how: ${LIMITS.how}); leave out every other field the owner said nothing about. days: ${DAYS.join(", ")}; leave it out for every day. deliver: "channel" (the owner's messaging app) or "alta" (read in Alta). An agent that starts from another one has all its skills: \`skills\` holds only what is added, \`without\` the ids of those to leave out.`,
  "Write name, role, how, title and do in the owner's language.",
].join("\n\n");

/** What follows a draft that is kept. */
export const THEN = "In one or two sentences, without repeating the draft, which the owner sees beside the conversation: when the draft starts from an agent that is ready to use and the owner has not agreed to it yet, name it and ask; else ask the next thing that is not known; or, once nothing is missing, say that everything is there and that the button beside the conversation creates the agent. You never create it yourself, and you name no agent, skill, book or person that the owner or Alta did not name.";

/** What opens the conversation: the purpose, what to learn, the draft. */
export const openingContext = (a: { file: string; language?: string } & Listed): string => goalContext({
  purpose: "The owner of this machine wants a new agent. You make it with them, in this conversation: you ask, you write a draft, Alta checks it and shows it beside the conversation.",
  about: ABOUT(a),
  first: "Your first message asks what this new agent must do, in one short sentence, and says that a few words are enough.",
  asks: "Then one short question at a time. Write the draft as soon as you know what the agent must do, and again after each answer: the owner sees it fill in.",
  unanswered: "Nothing is made until the owner presses the button that creates it.",
  draft: a.file, form: FORM, then: `Once Alta says that it is kept: ${THEN[0].toLowerCase()}${THEN.slice(1)}`,
  language: a.language,
});

/** What is kept, in words the agent compares with what the owner asked for. */
export const keptText = (d: AgentDraft | null): string => (d ? `Kept now, all of it: ${JSON.stringify(d)}` : "Nothing is kept yet.");

/**
 * What the agent is given with each later text of the owner: what is kept, and what to do before it answers. A small model
 * forgets by then what opened the conversation, so what matters is said again, with the agents until the first draft.
 */
export const draftReminder = (a: { file: string; draft: AgentDraft | null; agents: Listed["agents"] }): string => [
  keptText(a.draft),
  `Before you write to the owner: when these words say anything about the agent they want, write the whole draft with your file tool (\`write\` or its like) to ${a.file}, with what is known so far. Never show the draft in your answer: the owner sees it beside the conversation. Only once the file is written, end with two or three words in their language: Alta checks it at once.`,
  ...(a.draft ? [] : [`First compare what they want with the agents ready to use. When the main job of one of them is that, put its id in \`from\`:\n${a.agents.map(x => `- ${x.id}: ${x.title}. ${x.summary}`).join("\n")}`]),
].join("\n\n");

/** An answer this short announces a draft and asks nothing. */
const ANNOUNCES = 40;
/** What the agent is given when it wrote no draft and the owner is left with nothing: no draft yet, or an answer that only announces one. */
export const missingDraft = (a: { file: string; draft: AgentDraft | null; answer: string }): string | undefined =>
  (a.draft && a.answer.trim().length > ANNOUNCES ? undefined
    : `There is no draft: the file ${a.file} was not written, so nothing changed. Call your file tool (\`write\` or its like) now and write the whole draft in it, as one JSON object, from what the owner said. If they said nothing about the agent they want, ask your question again instead.`);
