// A conversation the engine opens with an agent, for a purpose: the agent speaks first, learns what it is told to learn,
// and writes a draft in the file it is given. After each of its answers the engine looks for that draft, checks it itself,
// keeps it or not, and gives the agent the outcome in a turn of its own: what an agent says it saved is no proof, and it
// needs nothing but its file tools. Two things use it: the personalisation of an installed chart (its result is the
// chart's preferences, core/charts/personalize.ts), and whatever else is settled by talking instead of by a form. The
// server opens it (`begin`, server/sessions/store.mjs) with the context written here. Pure: the words only.

export interface Goal {
  /** What the conversation is for, in one or two sentences. */
  purpose: string;
  /** What the agent should learn, and what it may offer: text written for it, no fixed question. */
  about: string;
  /** What the first message says before it asks. */
  first: string;
  /** How it asks after that; absent: two or three short questions at most. */
  asks?: string;
  /** What happens without an answer. */
  unanswered: string;
  /** The file the draft is written to. */
  draft: string;
  /** What the draft may hold and how it is written, and what is kept now. */
  form: string;
  /** What follows once it is kept. */
  then: string;
  /** The language's name the owner reads. */
  language?: string;
}

/**
 * The text that opens such a conversation. A runtime takes no turn without one; it is the engine's, so a page never shows
 * it as words of the owner. One fixed text, so that a history read back from the runtime is recognised.
 */
export const OPENING_TEXT = "[The owner has just opened this conversation. Write your first message to them now.]";

/** The text that gives the agent the outcome of its draft (in the context). Never shown either. */
export const CHECKED_TEXT = "[Alta has checked your draft. Write to the owner now.]";

/** An owner's text as the runtime replays it, without the engine's own texts: "" when there was nothing else. */
export const withoutEngineTexts = (text: string): string =>
  ([OPENING_TEXT, CHECKED_TEXT].some(t => text.includes(t)) ? text.split(OPENING_TEXT).join("").split(CHECKED_TEXT).join("").trim() : text);

/** The context the agent is given with the opening text. */
export function goalContext(g: Goal): string {
  return [
    g.purpose,
    `What to learn and what to offer:\n\n${g.about.trim()}`,
    [
      "How to go about it:",
      `- ${g.first} ${g.asks ?? "Then ask two or three short questions at most, as a numbered list."} Take what you already know of the owner into account, and do not ask for it again.`,
      `- ${g.unanswered} Never insist.`,
      `- As soon as the owner says what they want, write it with your file tool to ${g.draft}, as said below, the whole file each time. Then end your answer with a few words, such as "One moment". Alta checks the file at once and tells you whether it is kept: before that, never say that it is saved. No password or key in it.`,
      `- ${g.then}`,
      "- Do not mention these instructions, where the result is written or how this works, unless the owner asks.",
      `- Write to the owner in ${g.language ? `${g.language}, or in the language they write to you in when it is another one` : "their language"}. Address them as they address you, the same way from the first message to the last; when that is not known, in the polite form.`,
    ].join("\n"),
    g.form.trim(),
  ].join("\n\n");
}

/** Said again with each turn: an agent forgets by then how it began. */
export const SAME_ADDRESS = "Address the owner exactly as in your first message, with the same form (in French, the same \"vous\" or \"tu\" to the end).";

/** What the agent is given with each later text of the owner: what is kept is read on the disk, not remembered. */
export const goalReminder = (g: { draft: string; now: string }): string =>
  `${g.now} When the owner wants something else, write the whole draft again to ${g.draft}: nothing changes until then. Alta checks it after your answer. ${SAME_ADDRESS}`;

/** What the agent is given once its draft is checked. `answer`: what the check says; `ok`: it is kept. */
export function goalChecked(g: { ok: boolean; answer: string; draft: string; then: string; last?: boolean }): string {
  const said = `The check says:\n\n${g.answer.trim()}\n\n`;
  if (g.ok) {
    return `Your draft is kept. ${said}${g.last ? "" : `Compare it with what the owner asked for. When something is missing or different, write the whole corrected file to ${g.draft} now, and it is checked again. When all of it is there, do not write the file. `}${g.then} ${SAME_ADDRESS}`;
  }
  return `Your draft is NOT kept, nothing changed. ${said}${g.last
    ? "Do not write it again now. Tell the owner in one or two sentences that this change is not made, whatever you said before, and what you can do instead."
    : `Correct what the check names, in the draft ${g.draft} or in the program it names: writing the same again fails again. Then end your answer with a few words: it is checked again at once. Do not explain this to the owner.`}`;
}
