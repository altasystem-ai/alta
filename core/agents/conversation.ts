// The words of the conversation that makes an agent (docs/standards/alta-agent-draft-0.1.md §3): what the agent that
// holds it is told, and what `alta-agent` prints to it. Pure.

import { goalContext } from "../sessions/goal";
import { CAN, DAYS, LIMITS, type AgentDraft } from "./draft";

export const agentCommand = (verb: "show" | "save" | "skills" | "look", id: string): string => `alta-agent ${verb} ${id}`;

export const ABOUT = (id: string, agents: string): string => `Learn, one after the other, and only what is not known yet:

1. What the agent must do. Once it is said, compare it with the agents ready to use, listed below. When the main job of one of them is what the owner asks for, say so in one sentence, with its name, and ask whether to start from it. A shared word or theme is not enough: most requests have none. Then say that none does this, and go on with a new agent.
2. Whether it does things on its own, regularly, or only answers. Never propose an hour or a reminder nobody asked for. When it does: which ones, then the day and the hour of each, then where its messages go (the channel of the owner, or Alta).
3. Whether it needs know-how (skills). \`${agentCommand("skills", id)}\` prints those Alta already has. When something is missing, or the owner wants more, there are four ways, and the owner picks: made from the books, videos and articles of a person or on a subject; looked for on the internet; one Alta has; written here together.
   - From books and videos: ask whose or on what, and what it is for. It is made apart, which takes a while: the agent is created without waiting. Where the books are is chosen beside this conversation: a file, Alta Library or a folder of the computer. Never ask for a list of titles, and never name a book yourself.
   - On the internet: \`${agentCommand("skills", id)} "<two words in English>"\`, then \`${agentCommand("look", id)} <id>\` for the one or two that fit. Say who made it, what it holds and what the check says. One that Alta sets aside is never offered.
   - Written together: ask what it must know, then write it.
4. Whether it needs the internet or to write files, only when its work calls for it.

How it speaks and what it must avoid come from what the owner says; propose a sensible default without asking. No model, account or technical word: Alta knows them.

${agents}`;

/** What opens the conversation: the purpose, what to learn, the draft's commands. */
export const openingContext = (a: { id: string; language?: string; agents: string; file: string }): string => goalContext({
  purpose: "The owner of this machine wants a new agent. You make it with them, in this conversation: you ask, you write a draft, Alta checks it and shows it beside the conversation.",
  about: ABOUT(a.id, a.agents),
  first: "Your first message asks what this new agent must do, in one short sentence, and says that a few words are enough.",
  asks: "Then one short question at a time.",
  unanswered: "Nothing is made until the owner presses the button that creates it.",
  result: {
    show: agentCommand("show", a.id), save: agentCommand("save", a.id),
    then: "Save as soon as you know what it must do, and again after each answer, before you write to the owner: they see the draft fill in beside the conversation, so never repeat it to them. Once nothing is missing, say in one sentence that everything is there and that the button beside the conversation creates it. You never create it yourself.",
    now: showText({ id: a.id, file: a.file, draft: null }),
  },
  language: a.language,
});

/** What `alta-agent show` prints. */
export const showText = (a: { file: string; draft: AgentDraft | null; id: string }): string => [
  `Write the draft in ${a.file}, one JSON object, the whole of it each time:`,
  JSON.stringify({
    name: "<its name, as the owner would call it, never an id>", emoji: "<one emoji>", role: "<what it is for, one sentence>",
    from: "<the id of an agent of the list it starts from; leave out for a new one>",
    how: "<how it works, how it speaks, what it never does: the text it will read>",
    tasks: [{ title: "<short>", at: "07:00", days: ["mon"], do: "<what to do and what to write>" }],
    skills: ["<an id of the list>", { name: "<name>", about: "<when to use it>", text: "<the know-how>" }, { from: "sources", subject: "<what to learn, a few words>", person: "<whose teaching; leave out when no one is named>", purpose: "<what it is for>" }],
    can: [`<${Object.keys(CAN).join(" or ")}, only when its work calls for it>`], deliver: "<channel or alta, only with tasks>",
  }, null, 1),
  `name, role and how are needed (name: ${LIMITS.name} characters, how: ${LIMITS.how}); leave out every other field the owner said nothing about. days: ${DAYS.join(", ")}; leave it out for every day. deliver: "channel" (the owner's messaging app) or "alta" (read in Alta). An agent that starts from another one has all its skills: \`skills\` holds only what is added, \`without\` the ids of those to leave out.`,
  "Write name, role, how, title and do in the owner's language.",
  a.draft ? `What is kept now:\n${JSON.stringify(a.draft, null, 1)}` : "Nothing is kept yet.",
  `Then run \`${agentCommand("save", a.id)}\`.`,
].join("\n\n");

/** The agents ready to use, as the conversation is told them: no other exists. */
export const agentsText = (all: { id: string; title: string; summary: string }[]): string => [
  "The agents ready to use:", ...all.map(a => `- ${a.id}: ${a.title}. ${a.summary}`), "Only these exist. None of them may fit: then leave `from` out.",
].join("\n");

/** What goes with each later text of the owner: what is kept is read on the disk, and what to do before answering. */
export const draftReminder = (a: { id: string; file: string; draft: AgentDraft | null }): string => [
  a.draft ? `Kept now: ${JSON.stringify(a.draft)}` : "Nothing is kept yet.",
  `Before you write to the owner: when this message says anything about the agent, write the whole draft in ${a.file} with what is known so far, run \`${agentCommand("save", a.id)}\` and read SAVED. Then, in one or two sentences, without repeating the draft: ask the next thing, or say that the button creates the agent. Not one name of an agent, a skill, a book or a person that the owner or a command did not give.`,
].join("\n");
