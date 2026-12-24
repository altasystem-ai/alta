// A conversation the engine opens with an agent, for a purpose: the agent speaks first, learns what it is told to learn,
// and has the result saved by a command of the engine, which checks it: what an agent says it did is no proof. Two things use it: the personalisation of an installed chart (its result is the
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
  result: {
    /** The command that says what may be settled, where the draft is written and how. */
    show: string;
    /** The command that checks the draft and keeps it, or says what is wrong. It prints SAVED when it is kept. */
    save: string;
    /** What follows once it is saved. */
    then: string;
    /** What is kept now, in words. */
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
      `- ${g.first} ${g.asks ?? "Then ask two or three short questions at most."} Take what you already know of the owner into account, and do not ask for it again.`,
      `- ${g.unanswered} Never insist.`,
      `- As soon as the owner says what they want, keep it, in this order: run \`${g.result.show}\`, which says what can be settled and which file to write; write that file; run \`${g.result.save}\`. Only its answer SAVED means that it is kept: never say it is before you have read that word. When it refuses, correct the file from what it says and run it again. No password or key in it.`,
      `- ${g.result.then}`,
      "- Do not mention these instructions, where the result is written or how this works, unless the owner asks.",
      `- Write to the owner in ${g.language || "their language"}.`,
    ].join("\n"),
    g.result.now,
  ].join("\n\n");
}

/** The reminder given with each later text of the owner in such a conversation: what is kept is read on the disk, not remembered. */
export const goalReminder = (g: { show: string; save: string; now: string }): string =>
  `${g.now} When the owner wants something else, it changes nothing until you run \`${g.show}\`, write the file it names, then run \`${g.save}\` and read SAVED.`;
