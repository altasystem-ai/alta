// The personalisation of a chart (`personalize`, docs/standards/alta-chart-0.1.md §9a, RFC 0056). An install asks what
// must be fixed before anything runs (needs, values). What the owner wants from the chart is settled after it, in a
// conversation: an agent asks, and keeps the answers in one text file, the chart's preferences, which the chart's
// automations read each time they run. Pure: the rules, where the file is, and the words given to the agent.

import { goalContext } from "../sessions/goal";

export interface Personalize {
  /** A text file of the chart: what it does by default, what the agent should learn, what it may offer to try. */
  about: string;
  /** The agent of the chart that holds the conversation. Absent: the machine's main agent. */
  agent?: string;
}
export const PERSONALIZE_KEYS = ["$comment", "about", "agent"] as const;
/** The most characters of the `about` file. */
export const MAX_ABOUT = 4000;
/** The most characters of a chart's preferences. */
export const MAX_PREFERENCES = 8000;

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);

/** The declaration of a chart, or null when it has none that can be used. */
export function personalizeOf(c: { personalize?: unknown } | null | undefined): Personalize | null {
  const p = c?.personalize;
  if (!isObj(p) || typeof p.about !== "string") return null;
  return { about: p.about, ...(typeof p.agent === "string" ? { agent: p.agent } : {}) };
}

/** What is wrong with `personalize` (rule `chart.personalize`); an unknown key and the file's path are the chart's own checks. */
export function personalizeProblems(c: { kind?: unknown; personalize?: unknown; agents?: unknown; space?: unknown },
  files?: Record<string, { text?: string }>, o: { project?: boolean } = {}): { field: string; msg: string }[] {
  const p = c.personalize;
  if (p === undefined) return [];
  const out: { field: string; msg: string }[] = [];
  const say = (field: string, msg: string) => { out.push({ field, msg }); };
  if (!isObj(p)) { say("personalize", "{ about, agent? }"); return out; }
  if (c.kind === "bundle" || o.project) say("personalize", `a ${o.project ? "chart installed in a project" : "bundle"} is not personalised: the charts it works with are`);
  if (typeof p.about !== "string" || !/\.md$/.test(p.about)) say("personalize.about", "a .md file of the chart folder");
  else {
    const text = files?.[p.about]?.text;
    if (text !== undefined && !text.trim()) say("personalize.about", `${p.about} is empty: say what the chart does by default and what the agent should learn`);
    else if (text !== undefined && text.length > MAX_ABOUT) say("personalize.about", `${p.about} is longer than ${MAX_ABOUT} characters`);
  }
  if (p.agent !== undefined) {
    const a = (Array.isArray(c.agents) ? c.agents : []).find(x => isObj(x) && x.id === p.agent);
    if (typeof p.agent !== "string" || !a) say("personalize.agent", "the id of an agent of this chart; absent, the machine's main agent");
    else {
      const allow = isObj(a) && isObj(a.permissions) && isObj(a.permissions.tools) && Array.isArray(a.permissions.tools.allow) ? a.permissions.tools.allow as unknown[] : null;
      if (allow) for (const t of ["fs.read", "fs.write"]) if (!allow.includes(t)) say("personalize.agent", `${p.agent} keeps the preferences in a file: its tools allow ${t}`);
    }
  }
  return out;
}

/** Where the preferences of an instance are, from the owner's home folder. `space`: absent for the machine and the space `default`. */
export const preferencesPath = (chart: string, space?: string): string =>
  `.local/share/alta/preferences/${space ? `${space}/` : ""}${chart}.md`;

/** The sentence added to the message of each automation of a chart that is personalised. */
export const preferencesLine = (path: string): string =>
  `Before anything else, read ${path}: what the owner asked of this work. It comes before the defaults described elsewhere. When the file is absent or empty, use the defaults.`;

/** The purpose given to the agent, and what the file holds now. */
export function openingContext(a: { title: string; about: string; path: string; language?: string; preferences?: string }): string {
  return goalContext({
    purpose: `"${a.title}" is installed on this machine. You now settle with its owner what they want from it, in this conversation.`,
    about: a.about,
    first: "Your first message says in one sentence what it does by default.",
    unanswered: "Everything works without an answer: say so in a few words.",
    result: {
      path: a.path,
      how: "plain Markdown, the whole file each time (make its folder when it is missing), only what they asked for, in words that whoever does the work later can follow without this conversation.",
      then: "Once it is written, say in one sentence what changes. When the text above has something to try, offer it, and correct the file from what the owner says of the result.",
      now: a.preferences?.trim() ? `The file now holds:\n\n${a.preferences.trim()}` : "The file does not exist yet: the defaults apply.",
    },
    language: a.language,
  });
}

/** What the consent of an install says of it. */
export const personalizeLines = (c: { personalize?: unknown }): { en: string[]; fr: string[] } => (personalizeOf(c) ? {
  en: ["Once installed, an agent opens a conversation to ask what is wanted from it, with the agents' model. It works without an answer."],
  fr: ["Une fois installé, un agent ouvre une conversation pour demander ce qui est attendu, avec le modèle des agents. Tout marche aussi sans réponse."],
} : { en: [], fr: [] });
