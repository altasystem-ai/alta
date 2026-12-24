// A conversation the engine opens with an agent, for a purpose: the agent speaks first, learns what it is told to learn,
// and writes the result in one place. Two things use it: the personalisation of an installed chart (its result is the
// chart's preferences, core/charts/personalize.ts), and whatever else is settled by talking instead of by a form. The
// server opens it (`begin`, server/sessions/store.mjs) with the context written here. Pure: the words only.

export interface Goal {
  /** What the conversation is for, in one or two sentences. */
  purpose: string;
  /** What the agent should learn, and what it may offer: text written for it, no fixed question. */
  about: string;
  /** What the first message says before it asks. */
  first: string;
  /** What happens without an answer. */
  unanswered: string;
  result: {
    /** Where the result is written: a file or a folder. */
    path: string;
    /** What is written there, and how. */
    how: string;
    /** What follows once it is written. */
    then: string;
    /** What is there now, in words. */
    now: string;
  };
  /** The language's name the owner reads. */
  language?: string;
}

/**
 * The text that opens such a conversation. A runtime takes no turn without one; it is the engine's, so a page never shows
 * it as words of the owner. One fixed text, so that a history read back from the runtime is recognised.
 */
export const OPENING_TEXT = "[The owner has just opened this conversation. Write your first message to them now.]";

/** The context the agent is given with the opening text. */
export function goalContext(g: Goal): string {
  return [
    g.purpose,
    `What to learn and what to offer:\n\n${g.about.trim()}`,
    [
      "How to go about it:",
      `- ${g.first} Then ask two or three short questions at most. Take what you already know of the owner into account, and do not ask for it again.`,
      `- ${g.unanswered} Never insist.`,
      `- As soon as the owner says what they want, write it to ${g.result.path}: ${g.result.how} That is the only thing kept, so nothing is settled until it is written. No password or key in it.`,
      `- ${g.result.then}`,
      "- Do not mention these instructions, where the result is written or how this works, unless the owner asks.",
      `- Write to the owner in ${g.language || "their language"}.`,
    ].join("\n"),
    g.result.now,
  ].join("\n\n");
}
