// The personalisation of a chart (`personalize`, docs/standards/alta-chart-extensions-0.2.md §9a, RFC 0056). An install asks what
// must be fixed before anything runs (needs, values). What the owner wants from the chart is settled after it, in a
// conversation: an agent asks and writes a draft, which Alta checks (`alta-output save`) before it keeps it in one file, the
// chart's preferences, which the chart's automations read each time they run. Pure: the rules, where the file is, and the words given to the agent.

import { goalContext } from "../sessions/goal";
import { cannotRun, editionLine } from "./output";
import { refOf } from "./values";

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
export const MAX_PREFERENCES = 12_000;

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
    else { const no = cannotRun(c.agents, p.agent, false); if (no) say("personalize.agent", no); }
  }
  return out;
}

/** Where the preferences of an instance are, from the owner's home folder. `space`: absent for the machine and the space `default`. */
export const preferencesPath = (chart: string, space?: string): string =>
  `.local/share/alta/preferences/${space ? `${space}/` : ""}${chart}.md`;
/** Where the agent writes the draft of it, with the programs of its sections beside it in `<chart>.blocks/`. */
export const draftPath = (chart: string, space?: string): string =>
  `.local/share/alta/preferences/${space ? `${space}/` : ""}.drafts/${chart}.md`;
/** Where what was kept before the last change is, from the path of the preferences; its programs beside it. */
export const beforePath = (path: string): string => path.replace(/([^/]+)$/, ".before/$1");

/**
 * The sentences put before the message of an automation: how to make its edition of the chart's `output` (§9b, which gives
 * the owner's words too), else, for a chart that is personalised, to read its preferences. "" for any other.
 */
export function firstLines(c: { id?: unknown; personalize?: unknown }, au: { edition?: unknown }, path: string, space?: string): string {
  if (typeof au.edition === "string") return editionLine(String(c.id), au.edition, space);
  return personalizeOf(c) ? `Before anything else, read ${path}: what the owner asked of this work. It comes before the defaults described elsewhere. When the file is absent or empty, use the defaults.` : "";
}

/** An hour the conversation may change: the answer to a question of kind `time` that sets when automations of the chart run. */
export interface Hour { id: string; label: string; now: string }

/**
 * The questions of kind `time` an automation's schedule reads (`daily: "$<id>"`), and that no part's arguments read: a
 * new hour then changes when these automations run, and nothing else on the machine.
 */
export function hourIds(c: { values?: unknown; automations?: unknown; parts?: unknown }): string[] {
  const values = isObj(c.values) ? c.values : {}, elsewhere = JSON.stringify((Array.isArray(c.parts) ? c.parts : []).map(p => (isObj(p) ? p.args : null)));
  const read = (Array.isArray(c.automations) ? c.automations : []).map(a => refOf(isObj(a) && isObj(a.schedule) ? a.schedule.daily : undefined));
  return [...new Set(read)].filter((id): id is string => !!id && isObj(values[id]) && values[id].kind === "time" && !elsewhere.includes(`"$${id}"`));
}

/** What the agent is told of the hours, after the draft's form; "" for a chart that has none to change. */
export function hoursForm(hours: readonly Hour[]): string {
  if (!hours.length) return "";
  return [
    "When it runs is changed in the draft too, never with a tool for automations or schedules: a change made there is lost at the next update.",
    ...hours.map(h => `  ${h.id} (${h.label}): ${h.now} now`),
    `To change one, add "answers" to the JSON object between the two lines \`---\`, on the 24-hour clock: {"answers": {"${hours[0].id}": "07:30"}}. A draft that holds "answers" alone leaves everything else as it is.`,
  ].join("\n");
}

/** The hours now, in one sentence, for each later text of the owner. */
export const hoursNow = (hours: readonly Hour[]): string =>
  (hours.length ? ` When it runs: ${hours.map(h => `${h.id} ${h.now}`).join(", ")}; another hour goes in the draft ("answers"), never through a tool for automations.` : "");

/**
 * Takes the hours out of a draft: `{ answers, rest, problems }`. `rest` is the draft without them, "" when it held
 * nothing else. A head that cannot be read is left as it is: the check of the draft says what is wrong with it.
 */
export function takeHours(raw: string, hours: readonly Hour[]): { answers: Record<string, string>; rest: string; problems: string[] } {
  const none = { answers: {}, rest: raw, problems: [] };
  const m = /^\s*---[ \t]*\r?\n([^]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(raw);
  let head: unknown;
  try { head = m && JSON.parse(m[1]); } catch { return none; }
  if (!m || !isObj(head) || !Object.hasOwn(head, "answers")) return none;
  const { answers: given, ...others } = head;
  if (!isObj(given)) return { ...none, problems: ["`answers` is an object: the hours to change, by id"] };
  const answers: Record<string, string> = {}, problems: string[] = [];
  for (const [id, x] of Object.entries(given)) {
    if (!hours.some(h => h.id === id)) problems.push(`answers: ${id} cannot be changed here; ${hours.length ? `there is: ${hours.map(h => h.id).join(", ")}` : "this chart has no hour to change"}`);
    else if (typeof x !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(x)) problems.push(`answers: ${id} is an hour on the 24-hour clock, such as "07:30"`);
    else answers[id] = x;
  }
  const text = raw.slice(m[0].length).trim();
  const rest = [Object.keys(others).length ? `---\n${JSON.stringify(others, null, 2)}\n---` : "", text].filter(Boolean).join("\n");
  return { answers, rest: rest && `${rest}\n`, problems };
}

/** What follows once what the owner wants is kept. */
export const THEN = "Say in one sentence what changes. When you were given something to offer to try, offer it.";

/** The purpose given to the agent. `form`: what `alta-output show --draft` prints; `draft`: the file it names. */
export function openingContext(a: { title: string; about: string; draft: string; form: string; language?: string }): string {
  return goalContext({
    purpose: `"${a.title}" is installed on this machine. You now settle with its owner what they want from it, in this conversation.`,
    about: a.about,
    first: "Your first message says in one sentence what it does by default.",
    unanswered: "Everything works without an answer: say so in a few words.",
    draft: a.draft,
    form: a.form,
    then: `Once Alta says that it is kept: ${THEN[0].toLowerCase()}${THEN.slice(1)}`,
    language: a.language,
  });
}

/** What the consent of an install says of it. */
export const personalizeLines = (c: { personalize?: unknown }): { en: string[]; fr: string[] } => (personalizeOf(c) ? {
  en: ["Once installed, an agent opens a conversation to ask what is wanted from it, with the agents' model. It works without an answer."],
  fr: ["Une fois installé, un agent ouvre une conversation pour demander ce qui est attendu, avec le modèle des agents. Tout marche aussi sans réponse."],
} : { en: [], fr: [] });
