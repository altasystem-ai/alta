// alta.flow/0.1: a flow of work (docs/standards/alta-flow-0.1.md). A flow says how one piece of work (a course, a
// video, a report) goes from its inputs to its outputs: the steps, who does each one (an agent of a chart, or a
// person), what each step reads and writes, where a person or a checking agent says yes or no, and where a "no" sends
// the work back. It names no runtime and no engine: the agents run on the runtime their chart is bound to
// (alta-runtime-0.1), and the flow runs on any engine that follows the run rules of core/flows/run.ts (the local
// engine of the server, Inngest, ...). A flow is data: nothing in it is run as code, there is no templating.

import { RUNTIME_CAPABILITIES } from "../runtimes/runtime";
import { isAltaTool } from "../runtimes/tools";
import { isVersion } from "../charts/semver";
import { cronNumbers, parseCron, zoneOk } from "../automations/cron";
import { BLOCK_KEY } from "../knowledge/profile";
import { ANDROID_PACKAGE, ITEM_KEY, MAX_PHONE_ACTS, MAX_PHONE_APPS, PHONE_NODE, type FlowPhone } from "../phones/phone";
import { EVENT_KEY, eventKeys, isEventName, isSayable, MAX_EVENT_KEYS, MAX_EVENT_TEXT, RUN_FACTS, type EventValue } from "../events/events";

export const FLOW_SCHEMA = "alta.flow/0.1";

export type FlowText = { en: string; fr?: string; [lang: string]: string | undefined };

/** What a person gives to start a run (closed). */
export const INPUT_KINDS = ["file", "files", "text", "choice", "choices"] as const;
export type InputKind = (typeof INPUT_KINDS)[number];

export interface FlowChoice { id: string; label: FlowText }
export interface FlowInput {
  kind: InputKind;
  label: FlowText;
  hint?: FlowText;
  /** Default true. An input left out is "absent" for a step's `when`. */
  required?: boolean;
  /** file, files: the file extensions accepted, lower case, without the dot. */
  accept?: string[];
  /** choice, choices: the closed list. */
  choices?: FlowChoice[];
}

/** Who does a step (closed): an agent of the chart (it thinks with a mind: the LLM steps), a script of the flow's
 *  folder (code, and the calls to online services), or a person. */
export const STEP_BY = ["agent", "script", "human"] as const;
export type StepBy = (typeof STEP_BY)[number];
/** What a person is asked at a human step (closed). */
export const STEP_ASKS = ["review", "files", "text", "pick"] as const;
export type StepAsk = (typeof STEP_ASKS)[number];
/** How a script is started (closed), from the extension of its file: `.mjs`/`.js` node, `.py` python3, `.sh` sh. */
export const SCRIPT_RUNNERS: Record<string, string> = { mjs: "node", js: "node", py: "python3", sh: "sh" };
/** What a step may cost (closed): nothing, a model call, a paid online service. */
export const STEP_SPENDS = ["none", "model", "service"] as const;
export type StepSpends = (typeof STEP_SPENDS)[number];

/** An event a step says when it is done. A fact is written in the flow, or taken from an input of the run. */
export interface StepEmit { event: string; data?: Record<string, EventValue | { from: string }> }
export const MAX_EMITS = 4;

/** A list a step writes for the steps that run once per item of it (`each`): the file `items.json` of its folder. */
export const LIST_FILE = "items.json";
export const MAX_LIST_ITEMS = 100;
export const MAX_ITEM_TITLE = 120;
export interface ListItem { id: string; title?: string; file?: string }
/** A file of the list's folder an item names: a relative path inside the folder, no `..`, no absolute path, no dot folder. */
export const isListFile = (p: unknown) => typeof p === "string" && p.length > 0 && p.length <= 240 && !p.startsWith("/") && !/^[A-Za-z]:/.test(p)
  && !p.includes("\\") && p.split("/").every(seg => seg.length > 0 && seg !== "." && seg !== ".." && !seg.startsWith("."));

/**
 * The items of a list as its step wrote them (`{ "items": [{ "id", "title"?, "file"? }] }`), or why they are not a
 * list: each id a name (it is a folder's name in the run), each once, 100 at most; `file` a relative path of the
 * folder. No item is a list too: its steps do not run. A pick (`ask: "pick"`, alta-flow §5.4) reads the same file with
 * its own bounds on top: 1 to 50 items, each with a title (`itemsProblems`).
 */
export function listItems(doc: unknown): { items: ListItem[] } | { problem: string } {
  const raw = (doc as { items?: unknown } | null)?.items;
  if (!doc || typeof doc !== "object" || Array.isArray(doc) || !Array.isArray(raw)) return { problem: `${LIST_FILE} is { "items": [{ "id", "title"? }] }` };
  if (raw.length > MAX_LIST_ITEMS) return { problem: `${LIST_FILE} holds ${raw.length} items: at most ${MAX_LIST_ITEMS}` };
  const items: ListItem[] = [];
  const seen = new Set<string>();
  for (const x of raw as { id?: unknown; title?: unknown }[]) {
    if (!x || typeof x !== "object" || typeof x.id !== "string" || !NAME.test(x.id)) return { problem: `${LIST_FILE}: each item has an id matching ${NAME.source}` };
    if (seen.has(x.id)) return { problem: `${LIST_FILE}: the id ${x.id} is used twice` };
    if (x.title !== undefined && (typeof x.title !== "string" || !x.title.trim() || x.title.length > MAX_ITEM_TITLE || /[\u0000-\u001f\u007f]/.test(x.title))) return { problem: `${LIST_FILE}: the title of ${x.id} is one line of ${MAX_ITEM_TITLE} characters at most` };
    const file = (x as { file?: unknown }).file;
    if (file !== undefined && !isListFile(file)) return { problem: `${LIST_FILE}: the file of ${x.id} is a relative path of the folder` };
    seen.add(x.id);
    items.push({ id: x.id, ...(x.title !== undefined ? { title: x.title.trim() } : {}), ...(file !== undefined ? { file: file as string } : {}) });
  }
  return { items };
}

/** The names a flow's steps write as lists: those a step's `each` names, with the step that writes each one. */
export function listsOf(flow: Pick<Flow, "inputs" | "steps">): Map<string, string> {
  const out = new Map<string, string>();
  for (const s of flow.steps ?? []) {
    if (typeof s?.each !== "string" || Object.hasOwn(flow.inputs ?? {}, s.each)) continue;
    const w = flow.steps.find(x => Array.isArray(x?.writes) && x.writes.includes(s.each!));
    if (w) out.set(s.each, w.id);
  }
  return out;
}

export interface FlowStep {
  id: string;
  title: FlowText;
  by: StepBy;
  /** by agent: the id of an agent of the flow's chart. */
  agent?: string;
  /** by script: the program, a file of the flow's folder (`scripts/<name>.mjs|.js|.py|.sh`). */
  run?: string;
  /** by script or agent: the online service it calls, an id of the flow's `services`. */
  service?: string;
  /** by script or agent: how many times a failed run is tried again before the step fails, and how long to wait between. */
  retry?: { times: number; wait?: string };
  /** by human: what the person is asked. */
  ask?: StepAsk;
  /** ask pick: the name an earlier step writes, whose folder holds `items.json`, the items the person keeps some of. */
  items?: string;
  /** ask pick: how many items may be kept (default min 0, max all). */
  pick?: { min?: number; max?: number };
  /** ask review: a standing agreement of the owner may answer it yes (decisions, alta-decisions-0.1 §3). */
  agreeable?: true;
  /** The events the engine says when the step is done (alta-event-0.1): a chart's or a `custom.` one, with its facts. */
  emits?: StepEmit[];
  /** by human: who is asked ("the client"). Shown to people only; the engine never reads it. */
  to?: FlowText;
  /** The instructions, a Markdown file of the flow's folder (`briefs/<step>.md`), given to the agent or shown to the person. */
  brief?: string;
  /** Steps that must be done (or skipped) first. */
  after?: string[];
  /** One instance of the step per item: of an input of kind `choices` (one per language, say), or of a list an
   *  earlier step writes (a name of its `writes`, whose folder holds `items.json`: one per book found, say). */
  each?: string;
  /** The step exists only when this input was given, or only when it was left out. */
  when?: { input: string; is: "given" | "absent" };
  /** A join (no `each`, after steps that run per item): an item whose steps failed for good is left out, and the step
   *  goes on with the others; at least one is needed. Without it, one item that fails holds the join back. */
  partial?: true;
  /** Names of what the step reads: inputs, or what an earlier step writes. */
  reads?: string[];
  /** Names of what the step writes; each name is written by one step only. */
  writes?: string[];
  /** The step says yes or no. On no, the step `back` runs again with the comment, then everything after it; at most `max` rounds (default 3). */
  verdict?: { back: string; max?: number };
  /** by agent: what the runtime must offer (alta-runtime §2.1). */
  needs?: string[];
  /** by agent: the Alta tools the agent must be allowed for this step (alta-runtime §6). */
  tools?: string[];
  spends?: StepSpends;
  /** How long the step may take before it fails (agent) or reminds (human): `30m`, `2h`, `7d`. */
  timeout?: string;
  /** by agent: the blocks of the space's profile that must hold before the step starts; else it waits (alta-knowledge-0.1 §7). */
  requires?: FlowRequires;
  /** by agent: the one phone the agent drives during the step, through the engine's guards (RFC 0036). */
  phone?: FlowPhone;
}

/** What must hold before a flow or a step starts (alta-knowledge-0.1 §7): blocks of the space's profile, each at least proposed or confirmed. */
export interface FlowRequires { blocks: Record<string, "proposed" | "confirmed"> }
/** The most blocks a flow or a step requires. */
export const MAX_REQUIRED_BLOCKS = 8;
/** A block a flow names: its id, or `<chart id>/<id>` for a block of one chart (a block's key, alta-knowledge-0.1 §1). */
export const REQUIRED_BLOCK = BLOCK_KEY;

/** An online service a step calls: what leaves the machine, and the secret it needs (read from the owner's store). */
export interface FlowService {
  id: string;
  title: FlowText;
  /** The hosts it talks to (no scheme, no path). */
  hosts: string[];
  /** What leaves the machine (closed, alta-chart §8): `prompts`, `files`, `messages`, `media`. */
  data: string[];
  /** The name of the secret the step gets in its environment (`HEYGEN_API_KEY`); never written in the flow. */
  secret?: string;
  spends?: StepSpends;
  /** How many steps may call the service at the same time, over every run of the flow on this machine. */
  limit?: { atOnce: number };
}

/** An event that starts a run of the flow by itself (alta-event-0.1), on an engine that can (`start.event`). */
export interface FlowTrigger {
  /** The event's name: one of the catalog, `custom.<name>`, or a chart's `chart.<chart id>.<name>`. This or `schedule`. */
  event?: string;
  /** A time instead of an event: five cron fields (minute hour day month weekday), `0 8 * * 1-5`. */
  schedule?: string;
  /** The time zone of `schedule` (an IANA name, `Europe/Paris`); the engine's own without it. */
  tz?: string;
  /** Only an event that holds these facts, each one equal. */
  when?: Record<string, EventValue>;
  /** What the run starts with, per input: a value written here, or `{ from }` a fact of the event. */
  inputs?: Record<string, string | string[] | { from: string }>;
  /** One run for several events: the run starts once `max` events came, or `wait` after the first one. */
  batch?: { max: number; wait: string };
  /** One run once no such event came for this long, with the last event's facts: 1s to 7d. Never with `batch`. */
  quiet?: string;
  /** At most `runs` starts per `per`. `over`: the events beyond wait their turn (`wait`, the default) or start nothing (`drop`). */
  limit?: { runs: number; per: string; over?: "wait" | "drop" };
  /** A fact of the event: each of its values has its own `quiet`, `limit` and `batch` (one per customer, say). */
  key?: string;
}
/** How a trigger's `limit` treats the events beyond it (closed). */
export const LIMIT_OVER = ["wait", "drop"] as const;
export const MAX_QUIET_MS = 7 * 24 * 3600_000;
export const MAX_LIMIT_RUNS = 1000;
/** `limit.per`: up to 7d when the events wait, 24h when they are dropped (what the engines hold). */
export const MAX_LIMIT_PER_MS = { wait: 7 * 24 * 3600_000, drop: 24 * 3600_000 } as const;
/** Five cron fields: minute, hour, day of the month, month, day of the week. Numbers, names, `*`, lists, ranges, steps. */
export const CRON = /^(\*|[0-9A-Za-z,\-]+)(\/[0-9]{1,2})?( (\*|[0-9A-Za-z,\-]+)(\/[0-9]{1,2})?){4}$/;
export const TIME_ZONE = /^[A-Za-z_]{2,20}(\/[A-Za-z0-9_+\-]{1,30}){0,2}$/;

export interface Flow {
  schema: typeof FLOW_SCHEMA;
  id: string;
  version: string;
  title: FlowText;
  summary?: FlowText;
  /** The chart whose agents do the agent steps. */
  chart?: string;
  inputs: Record<string, FlowInput>;
  /** The events that start a run without a person. Absent: only a person, or a program of the owner, starts one. */
  on?: FlowTrigger[];
  services?: FlowService[];
  steps: FlowStep[];
  /** What the run delivers: names written by steps. */
  outputs?: string[];
  /** The blocks of the space's profile that must hold for a run to start (alta-knowledge-0.1 §7). */
  requires?: FlowRequires;
  /** Names written by steps that are skill folders (a SKILL.md and its text files): when the run ends done, the
   *  engine keeps each one in the machine's store of skills, as a new revision (alta-skill-0.1). */
  skills?: string[];
}

export const FLOW_ID = /^[a-z][a-z0-9-]{1,40}$/;
export const NAME = /^[a-z][a-z0-9-]{0,31}$/;
export const DURATION = /^([1-9][0-9]{0,3})(s|m|h|d)$/;
export const BRIEF = /^[a-z0-9][a-z0-9._/-]{0,120}\.md$/;
export const MAX_ROUNDS = 10;
export const DEFAULT_ROUNDS = 3;
export const MAX_STEPS = 64;
export const MAX_RETRIES = 5;
/** The longest `timeout` and `retry.wait` of a step: 24d (a timer of the engines holds no more). */
export const MAX_STEP_MS = 24 * 24 * 3600_000;
export const SERVICE_DATA = ["prompts", "files", "messages", "media"] as const;
export const SCRIPT = /^[a-z0-9][a-z0-9._/-]{0,120}\.(mjs|js|py|sh)$/;
const HOST = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
/** The name of a secret: an environment variable. */
export const SECRET = /^[A-Z][A-Z0-9_]{1,63}$/;
/** The engine's own variables (its token, the host's key, the Inngest keys): a flow never names one as its secret. */
export const ENGINE_SECRET_PREFIXES = ["ALTA_", "INNGEST_"] as const;
export const engineSecret = (name: string): boolean => ENGINE_SECRET_PREFIXES.some(p => name.startsWith(p));
const SERVICE_KEYS = new Set(["$comment", "id", "title", "hosts", "data", "secret", "spends", "limit"]);
/** The most steps a service may let run together (`limit.atOnce`). */
export const MAX_AT_ONCE = 64;

const FLOW_KEYS = new Set(["$comment", "schema", "id", "version", "title", "summary", "chart", "inputs", "on", "services", "steps", "outputs", "requires", "skills"]);
const TRIGGER_KEYS = new Set(["$comment", "event", "schedule", "tz", "when", "inputs", "batch", "quiet", "limit", "key"]);
/** A batch holds 2 to MAX_BATCH events, and waits MAX_BATCH_WAIT_MS at most for them. */
export const MAX_BATCH = 100;
export const MAX_BATCH_WAIT_MS = 60_000;
/** The most events a flow may start on. */
export const MAX_TRIGGERS = 8;
const INPUT_KEYS = new Set(["$comment", "kind", "label", "hint", "required", "accept", "choices"]);
const STEP_KEYS = new Set(["$comment", "id", "title", "by", "agent", "run", "service", "retry", "ask", "items", "pick", "agreeable", "to", "emits", "brief", "after", "each", "when", "partial", "reads", "writes", "verdict", "needs", "tools", "spends", "timeout", "requires", "phone"]);
/** The most items a pick proposes (its `items.json`), and so the bounds of `pick.min` and `pick.max`. */
export const MAX_PICK = 50;

/** Milliseconds of a duration (`30m`, `2h`, `7d`), or null. */
export function durationMs(d: unknown): number | null {
  const m = typeof d === "string" ? DURATION.exec(d) : null;
  if (!m) return null;
  return Number(m[1]) * ({ s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 } as const)[m[2] as "s" | "m" | "h" | "d"];
}
/** A duration a step's timer can hold (`timeout`, `retry.wait`). */
const stepDuration = (d: unknown) => { const ms = durationMs(d); return ms !== null && ms <= MAX_STEP_MS; };

const isText = (t: unknown): t is FlowText =>
  !!t && typeof t === "object" && !Array.isArray(t) && typeof (t as FlowText).en === "string" && (t as FlowText).en.trim().length > 0
  && Object.values(t as object).every(v => typeof v === "string");

const strings = (x: unknown): x is string[] => Array.isArray(x) && x.every(s => typeof s === "string");

/** Everything the steps of a flow depend on, transitively: `ancestors(flow).get(id)` holds every step before `id`. */
export function ancestors(flow: Pick<Flow, "steps">): Map<string, Set<string>> {
  const byId = new Map(flow.steps.map(s => [s.id, s]));
  const memo = new Map<string, Set<string>>();
  const visit = (id: string, path: Set<string>): Set<string> => {
    const done = memo.get(id);
    if (done) return done;
    const out = new Set<string>();
    if (path.has(id)) return out;
    path.add(id);
    for (const a of byId.get(id)?.after ?? []) {
      if (!byId.has(a)) continue;
      out.add(a);
      for (const x of visit(a, path)) out.add(x);
    }
    path.delete(id);
    memo.set(id, out);
    return out;
  };
  for (const s of flow.steps) visit(s.id, new Set());
  return memo;
}

function cycle(flow: Pick<Flow, "steps">): string[] | null {
  const byId = new Map(flow.steps.map(s => [s.id, s]));
  const state = new Map<string, 1 | 2>();
  const stack: string[] = [];
  const dfs = (id: string): string[] | null => {
    state.set(id, 1); stack.push(id);
    for (const a of byId.get(id)?.after ?? []) {
      if (!byId.has(a)) continue;
      if (state.get(a) === 1) return [...stack.slice(stack.indexOf(a)), a];
      if (!state.has(a)) { const c = dfs(a); if (c) return c; }
    }
    stack.pop(); state.set(id, 2);
    return null;
  };
  for (const s of flow.steps) if (!state.has(s.id)) { const c = dfs(s.id); if (c) return c; }
  return null;
}

/** Does this step spend on a paid online service: its own `spends`, or the `spends` of the service it calls? */
export function spendsService(flow: Pick<Flow, "services">, s: FlowStep): boolean {
  if (s?.spends === "service") return true;
  const sv = s?.service && Array.isArray(flow.services) ? flow.services.find(x => x?.id === s.service) : undefined;
  return s?.spends === undefined && sv?.spends === "service";
}

/**
 * The steps a run goes on into after `id`, before the next human step: every step after it (transitively, by `after`)
 * reached without passing through a human step. What a yes to `id` lets happen with no other person asked.
 */
export function untilNextHuman(flow: Pick<Flow, "steps">, id: string): FlowStep[] {
  const steps = flow.steps.filter(s => s && typeof s === "object" && typeof s.id === "string");
  const out = new Map<string, FlowStep>();
  const queue = [id];
  while (queue.length) {
    const at = queue.shift()!;
    for (const s of steps) {
      if (out.has(s.id) || s.id === id || !Array.isArray(s.after) || !s.after.includes(at)) continue;
      if (s.by === "human") continue;
      out.set(s.id, s);
      queue.push(s.id);
    }
  }
  return [...out.values()];
}

export interface FlowEnv {
  /** The agents of the flow's chart, by id. Absent: agent ids are not checked (a warning). */
  agents?: readonly string[];
  /** The files of the flow's folder (paths relative to it). Absent: briefs are not checked. */
  files?: readonly string[];
  /** The blocks its chart declares or reads (`requirableBlocks`, core/charts/knowledge.ts). Absent: the blocks of `requires` are not checked. */
  blocks?: readonly string[];
}

/** Problems of a `requires` (empty = valid), each ending with its rule. */
function requiresProblems(at: string, r: unknown, blocks: ReadonlySet<string> | null, chart: string | undefined): string[] {
  const p: string[] = [];
  const o = r as Record<string, unknown>;
  if (!o || typeof o !== "object" || Array.isArray(o) || Object.keys(o).some(k => k !== "blocks") || !o.blocks || typeof o.blocks !== "object" || Array.isArray(o.blocks)) return [`${at}: requires is { blocks: { <block>: proposed | confirmed } } (flow.requires)`];
  const list = Object.entries(o.blocks as Record<string, unknown>);
  if (!list.length || list.length > MAX_REQUIRED_BLOCKS) p.push(`${at}: requires names 1 to ${MAX_REQUIRED_BLOCKS} blocks (flow.requires)`);
  for (const [k, v] of list) {
    if (!REQUIRED_BLOCK.test(k)) p.push(`${at}: requires.blocks.${k}: a block id, or <chart id>/<block id> (flow.requires)`);
    else if (blocks && !blocks.has(k)) p.push(`${at}: requires.blocks.${k}: a block the chart ${chart ?? ""} neither declares nor reads (knowledge) (flow.requires)`.replace("  (", " ("));
    if (v !== "proposed" && v !== "confirmed") p.push(`${at}: requires.blocks.${k}: proposed (at least proposed) or confirmed (flow.requires)`);
  }
  return p;
}

/** The tools a step with `phone` is allowed, and only such a step (RFC 0036). */
export const PHONE_TOOLS = ["phone.see", "phone.act"] as const;

/**
 * Problems of a step's `phone` (RFC 0036, rule flow.phone): on an agent step only; the phone named, taken from a text
 * or choice input, or from a key of the step's item (a list its `each` names, written by a script or agreed by a
 * person); 1 to 8 Android packages; 1 to 200 acts; `covers` and `files` names the step reads that a person agreed (an
 * input of kind file, or a name written by a step a person's review or pick comes after, before this step); `tools`
 * naming both phone tools, and only on a step with `phone`.
 */
function phoneProblems(flow: Flow, s: FlowStep, steps: FlowStep[], anc: Map<string, Set<string>>): string[] {
  const p: string[] = [];
  const at = `steps.${s.id}`;
  const tools = strings(s.tools) ? s.tools : [];
  const named = PHONE_TOOLS.filter(t => tools.includes(t));
  if (s.phone === undefined) {
    if (named.length) p.push(`${at}: tools names ${named.join(", ")}, which only a step with phone is allowed (flow.phone)`);
    return p;
  }
  if (s.by !== "agent") return [`${at}: phone is for an agent step (flow.phone)`];
  const ph = s.phone as unknown as Record<string, unknown>;
  if (!ph || typeof ph !== "object" || Array.isArray(ph)) return [`${at}: phone is { node, apps, acts?, covers?, files? } (flow.phone)`];
  for (const k of Object.keys(ph)) if (!["$comment", "node", "apps", "acts", "covers", "files"].includes(k)) p.push(`${at}.phone.${k}: unknown key (flow.unknown-key)`);
  const before = anc.get(s.id) ?? new Set<string>();
  // A name a person agreed: a step writes it, and a person's review or pick comes after that step and before this one.
  const agreed = (writer: FlowStep | undefined) => !!writer && steps.some(r => r.by === "human" && (r.ask === "review" || r.ask === "pick") && before.has(r.id) && (anc.get(r.id) ?? new Set<string>()).has(writer.id));
  const node = ph.node;
  const nodeKeys = node && typeof node === "object" && !Array.isArray(node) ? Object.keys(node) : [];
  if (typeof node === "string") { if (!PHONE_NODE.test(node)) p.push(`${at}: phone.node is the phone's id or name (${PHONE_NODE.source}), or { from: <input> }, or { item: <key> } (flow.phone)`); }
  else if (nodeKeys.length === 1 && typeof (node as { from?: unknown }).from === "string") {
    const from = (node as { from: string }).from;
    const input = Object.hasOwn(flow.inputs ?? {}, from) ? flow.inputs[from] : undefined;
    if (!input || (input.kind !== "text" && input.kind !== "choice")) p.push(`${at}: phone.node.from names a text or choice input of the flow (flow.phone)`);
  } else if (nodeKeys.length === 1 && typeof (node as { item?: unknown }).item === "string") {
    const key = (node as { item: string }).item;
    const writer = typeof s.each === "string" ? steps.find(x => strings(x.writes) && x.writes.includes(s.each as string)) : undefined;
    if (!ITEM_KEY.test(key) || key === "id" || key === "title" || key === "file") p.push(`${at}: phone.node.item is a key of the step's item (${ITEM_KEY.source}), not id, title or file (flow.phone)`);
    if (!writer) p.push(`${at}: phone.node.item names a key of the step's item: the step runs once per item of a list a step writes (each) (flow.phone)`);
    else if (writer.by !== "script" && !agreed(writer)) p.push(`${at}: phone.node.item: the list ${s.each} names the phones; it is written by a script, or by a step that a person's review or pick comes after, before this step (flow.phone)`);
  } else p.push(`${at}: phone.node is the phone's id or name, or { from: <input> }, or { item: <key> } (flow.phone)`);
  const apps = ph.apps;
  if (!strings(apps) || !apps.length || apps.length > MAX_PHONE_APPS || apps.some(a => !ANDROID_PACKAGE.test(a)) || new Set(apps).size !== apps.length)
    p.push(`${at}: phone.apps lists 1 to ${MAX_PHONE_APPS} Android package ids, each once (com.example.app) (flow.phone)`);
  if (ph.acts !== undefined && (!Number.isInteger(ph.acts) || (ph.acts as number) < 1 || (ph.acts as number) > MAX_PHONE_ACTS)) p.push(`${at}: phone.acts is a whole number from 1 to ${MAX_PHONE_ACTS} (flow.phone)`);
  for (const field of ["covers", "files"] as const) {
    if (ph[field] === undefined) continue;
    const c = ph[field];
    if (typeof c !== "string" || !NAME.test(c) || !(strings(s.reads) && s.reads.includes(c))) { p.push(`${at}: phone.${field} is a name the step reads (reads) (flow.phone)`); continue; }
    const input = Object.hasOwn(flow.inputs ?? {}, c) ? flow.inputs[c] : undefined;
    const ok = input ? input.kind === "file" || (field === "files" && input.kind === "files") : agreed(steps.find(x => strings(x.writes) && x.writes.includes(c)));
    if (!ok) p.push(`${at}: phone.${field} ${c} holds what the owner agreed: an input of kind file, or a name written by a step that a person's review or pick comes after, before this step (flow.phone)`);
  }
  if (named.length !== PHONE_TOOLS.length) p.push(`${at}: a step with phone names ${PHONE_TOOLS.join(" and ")} in tools (flow.phone)`);
  return p;
}

/** Problems of a flow (empty = valid). Each message ends with its rule id in brackets. */
export function checkFlow(f: unknown, env: FlowEnv = {}): string[] {
  const p: string[] = [];
  const flow = f as Flow;
  if (!flow || typeof flow !== "object" || Array.isArray(flow)) return ["the flow must be an object (flow.schema)"];
  if (flow.schema !== FLOW_SCHEMA) p.push(`schema must be ${FLOW_SCHEMA} (flow.schema)`);
  for (const k of Object.keys(flow)) if (!FLOW_KEYS.has(k)) p.push(`${k}: unknown key (flow.unknown-key)`);
  if (typeof flow.id !== "string" || !FLOW_ID.test(flow.id)) p.push(`id must match ${FLOW_ID.source} (flow.id)`);
  if (!isVersion(flow.version)) p.push("version must be a semver MAJOR.MINOR.PATCH (flow.version)");
  if (!isText(flow.title)) p.push("title must be a text with en (flow.texts)");
  if (flow.summary !== undefined && !isText(flow.summary)) p.push("summary must be a text with en (flow.texts)");
  if (flow.chart !== undefined && (typeof flow.chart !== "string" || !/^[a-z][a-z0-9-]{1,40}$/.test(flow.chart))) p.push("chart must be a chart id (flow.chart)");
  if (JSON.stringify(flow).match(/\{\{|\$\{|<%/)) p.push("no template marks ({{, ${, <%) in a flow (flow.no-template)");
  const blocks = env.blocks ? new Set(env.blocks) : null;
  if (flow.requires !== undefined) {
    if (!flow.chart) p.push("requires: a flow that waits for blocks of a space names its chart (flow.requires)");
    p.push(...requiresProblems("requires", flow.requires, blocks, flow.chart));
  }

  // Inputs.
  const inputs = flow.inputs && typeof flow.inputs === "object" && !Array.isArray(flow.inputs) ? flow.inputs : null;
  if (!inputs) p.push("inputs must be an object (flow.input)");
  const inputIds = new Set(Object.keys(inputs ?? {}));
  for (const [id, i] of Object.entries(inputs ?? {})) {
    const at = `inputs.${id}`;
    if (!NAME.test(id)) p.push(`${at}: id must match ${NAME.source} (flow.input)`);
    if (!i || typeof i !== "object") { p.push(`${at}: must be an object (flow.input)`); continue; }
    for (const k of Object.keys(i)) if (!INPUT_KEYS.has(k)) p.push(`${at}.${k}: unknown key (flow.unknown-key)`);
    if (!(INPUT_KINDS as readonly string[]).includes(i.kind)) p.push(`${at}: kind must be one of ${INPUT_KINDS.join(", ")} (flow.input)`);
    if (!isText(i.label)) p.push(`${at}: label must be a text with en (flow.texts)`);
    if (i.hint !== undefined && !isText(i.hint)) p.push(`${at}: hint must be a text with en (flow.texts)`);
    if (i.required !== undefined && typeof i.required !== "boolean") p.push(`${at}: required must be true or false (flow.input)`);
    const isFile = i.kind === "file" || i.kind === "files", isChoice = i.kind === "choice" || i.kind === "choices";
    if (i.accept !== undefined && (!isFile || !strings(i.accept) || !i.accept.length || i.accept.some(x => !/^[a-z0-9]{1,10}$/.test(x))))
      p.push(`${at}: accept is a list of extensions (lower case, no dot), for a file input only (flow.input-accept)`);
    if (isChoice) {
      if (!Array.isArray(i.choices) || !i.choices.length) p.push(`${at}: a ${i.kind} input lists its choices (flow.input-choices)`);
      else {
        const seen = new Set<string>();
        for (const c of i.choices) {
          if (!c || typeof c.id !== "string" || !NAME.test(c.id) || seen.has(c.id)) p.push(`${at}: each choice has a unique id matching ${NAME.source} (flow.input-choices)`);
          else seen.add(c.id);
          if (!isText(c?.label)) p.push(`${at}: choice ${String(c?.id)} needs a label with en (flow.texts)`);
        }
      }
    } else if (i.choices !== undefined) p.push(`${at}: choices only on a choice or choices input (flow.input-choices)`);
  }

  // Triggers.
  if (flow.on !== undefined && (!Array.isArray(flow.on) || !flow.on.length || flow.on.length > MAX_TRIGGERS)) p.push(`on is a list of 1 to ${MAX_TRIGGERS} events that start a run (flow.on)`);
  for (const [n, t] of (Array.isArray(flow.on) ? flow.on : []).entries()) {
    const at = `on.${n + 1}`;
    if (!t || typeof t !== "object" || Array.isArray(t)) { p.push(`${at}: must be { event, when?, inputs? } (flow.on)`); continue; }
    for (const k of Object.keys(t)) if (!TRIGGER_KEYS.has(k)) p.push(`${at}.${k}: unknown key (flow.unknown-key)`);
    const timed = t.schedule !== undefined;
    if (timed) {
      if (t.event !== undefined) { p.push(`${at}: an event or a schedule, not both (flow.on)`); continue; }
      if (typeof t.schedule !== "string" || !CRON.test(t.schedule) || !parseCron(cronNumbers(t.schedule))) p.push(`${at}: schedule is five cron fields, minute hour day month weekday, each in its range: 0 8 * * 1-5 (flow.on-schedule)`);
      if (t.tz !== undefined && (typeof t.tz !== "string" || !TIME_ZONE.test(t.tz) || !zoneOk(t.tz))) p.push(`${at}: tz is a time zone name: Europe/Paris (flow.on-schedule)`);
      for (const k of ["when", "batch", "quiet", "limit", "key"] as const) if (t[k] !== undefined) p.push(`${at}: ${k} is for a start on an event (flow.on-schedule)`);
    } else {
      if (t.tz !== undefined) p.push(`${at}: tz is for a schedule (flow.on-schedule)`);
      if (!isEventName(t.event)) { p.push(`${at}: event must be a name of the catalog of alta-event-0.1, custom.<name>, or chart.<chart id>.<name> (flow.on)`); continue; }
    }
    const facts = timed ? [] : eventKeys(t.event as string);
    const fact = (k: unknown) => typeof k === "string" && EVENT_KEY.test(k) && (!facts || facts.includes(k));
    const whatFacts = timed ? "nothing: a schedule carries no fact" : facts ? `a fact of ${t.event}: ${facts.join(", ")}` : `a short word (${EVENT_KEY.source})`;
    if (!timed) {
      if (t.quiet !== undefined) {
        const ms = durationMs(t.quiet);
        if (ms === null || ms > MAX_QUIET_MS) p.push(`${at}: quiet is a duration from 1s to 7d (flow.on-pace)`);
        if (t.batch !== undefined) p.push(`${at}: quiet starts one run with the last event, batch one run with all of them: one or the other (flow.on-pace)`);
      }
      if (t.limit !== undefined) {
        const l = t.limit as unknown as Record<string, unknown>;
        const over = l && typeof l === "object" && l.over !== undefined ? l.over : "wait";
        const ms = l && typeof l === "object" ? durationMs(l.per) : null;
        if (!l || typeof l !== "object" || Array.isArray(l) || Object.keys(l).some(k => !["runs", "per", "over"].includes(k)) || !Number.isInteger(l.runs) || (l.runs as number) < 1 || (l.runs as number) > MAX_LIMIT_RUNS || !(LIMIT_OVER as readonly unknown[]).includes(over) || ms === null || ms > MAX_LIMIT_PER_MS[over as "wait" | "drop"])
          p.push(`${at}: limit is { runs: 1 to ${MAX_LIMIT_RUNS}, per: 1s to 7d (24h with over: drop), over?: wait | drop } (flow.on-pace)`);
        else if (over === "drop" && t.batch !== undefined) p.push(`${at}: a batch never drops events: limit.over is wait with batch (flow.on-pace)`);
      }
      if (t.key !== undefined) {
        if (!fact(t.key)) p.push(`${at}: key must be ${whatFacts} (flow.on-pace)`);
        else if (t.quiet === undefined && t.limit === undefined && t.batch === undefined) p.push(`${at}: key goes with quiet, limit or batch (flow.on-pace)`);
      }
    }
    if (t.when !== undefined) {
      if (!t.when || typeof t.when !== "object" || Array.isArray(t.when) || !Object.keys(t.when).length) p.push(`${at}: when is an object of facts the event must hold (flow.on)`);
      else for (const [k, v] of Object.entries(t.when)) {
        if (!fact(k)) p.push(`${at}.when.${k}: must be ${whatFacts} (flow.on)`);
        else if (!((typeof v === "string" && v.length <= MAX_EVENT_TEXT) || (typeof v === "number" && Number.isFinite(v)) || typeof v === "boolean")) p.push(`${at}.when.${k}: a text, a number, or true or false (flow.on)`);
      }
    }
    if (t.batch !== undefined) {
      const b = t.batch as unknown as Record<string, unknown>;
      const ms = b && typeof b === "object" ? durationMs(b.wait) : null;
      if (!b || typeof b !== "object" || Array.isArray(b) || Object.keys(b).some(k => k !== "max" && k !== "wait") || !Number.isInteger(b.max) || (b.max as number) < 2 || (b.max as number) > MAX_BATCH || ms === null || ms > MAX_BATCH_WAIT_MS)
        p.push(`${at}: batch is { max: 2 to ${MAX_BATCH}, wait: 1s to ${MAX_BATCH_WAIT_MS / 1000}s } (flow.on)`);
    }
    const given = t.inputs === undefined ? {} : t.inputs && typeof t.inputs === "object" && !Array.isArray(t.inputs) ? t.inputs : (p.push(`${at}: inputs is an object, one entry per input of the flow (flow.on)`), {});
    for (const [id, v] of Object.entries(given)) {
      const i = inputs?.[id];
      if (!i || typeof i !== "object") { p.push(`${at}.inputs.${id}: not an input of the flow (flow.on)`); continue; }
      if (typeof v === "string" || strings(v)) {
        if (i.kind === "file" || i.kind === "files") p.push(`${at}.inputs.${id}: a file comes from the event ({ "from": "file" }), never from a path written in the flow (flow.on)`);
        else if ((i.kind === "choices") !== Array.isArray(v)) p.push(`${at}.inputs.${id}: ${i.kind === "choices" ? "a list of choice ids" : "one value"} (flow.on)`);
        else if (i.kind !== "text" && (Array.isArray(v) ? v : [v]).some(x => !(i.choices ?? []).some(c => c?.id === x))) p.push(`${at}.inputs.${id}: not a choice of this input (flow.on)`);
      } else if (!v || typeof v !== "object" || Object.keys(v).some(k => k !== "from") || !fact((v as { from?: unknown }).from)) p.push(`${at}.inputs.${id}: a value, or { "from": <${whatFacts}> } (flow.on)`);
    }
    for (const [id, i] of Object.entries(inputs ?? {})) if (i && typeof i === "object" && i.required !== false && !(id in given)) p.push(`${at}: the input ${id} is required, so the event must give it (inputs.${id}) (flow.on)`);
  }

  // Services.
  const serviceIds = new Set<string>();
  if (flow.services !== undefined && !Array.isArray(flow.services)) p.push("services must be a list (flow.service)");
  for (const sv of Array.isArray(flow.services) ? flow.services : []) {
    const at = `services.${String(sv?.id)}`;
    if (!sv || typeof sv.id !== "string" || !NAME.test(sv.id) || serviceIds.has(sv.id)) { p.push(`services: each service has a unique id matching ${NAME.source} (flow.service)`); continue; }
    serviceIds.add(sv.id);
    for (const k of Object.keys(sv)) if (!SERVICE_KEYS.has(k)) p.push(`${at}.${k}: unknown key (flow.unknown-key)`);
    if (!isText(sv.title)) p.push(`${at}: title must be a text with en (flow.texts)`);
    if (!strings(sv.hosts) || !sv.hosts.length || sv.hosts.some(h => !HOST.test(h))) p.push(`${at}: hosts lists host names, no scheme, port or path (flow.service-hosts)`);
    if (!strings(sv.data) || sv.data.some(d => !(SERVICE_DATA as readonly string[]).includes(d))) p.push(`${at}: data lists what leaves the machine: ${SERVICE_DATA.join(", ")} (flow.service)`);
    if (sv.secret !== undefined && (typeof sv.secret !== "string" || !SECRET.test(sv.secret))) p.push(`${at}: secret is the NAME of an environment variable (upper case), never its value (flow.service-secret)`);
    else if (typeof sv.secret === "string" && engineSecret(sv.secret)) p.push(`${at}: secret ${sv.secret} is a variable of the engine itself (${ENGINE_SECRET_PREFIXES.map(x => `${x}*`).join(", ")}): a flow's step never gets one (flow.service-secret)`);
    if (sv.spends !== undefined && !(STEP_SPENDS as readonly string[]).includes(sv.spends)) p.push(`${at}: spends must be one of ${STEP_SPENDS.join(", ")} (flow.spends)`);
    if (sv.limit !== undefined) {
      const l = sv.limit as unknown;
      const plain = !!l && typeof l === "object" && !Array.isArray(l) && Object.keys(l).every(k => k === "atOnce");
      const n = plain ? (l as { atOnce?: unknown }).atOnce : undefined;
      if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > MAX_AT_ONCE) p.push(`${at}: limit is { atOnce }, a whole number from 1 to ${MAX_AT_ONCE} (flow.service-limit)`);
    }
  }

  // Steps.
  if (!Array.isArray(flow.steps) || !flow.steps.length) { p.push("steps must be a list of one step or more (flow.step)"); return p; }
  if (flow.steps.length > MAX_STEPS) p.push(`at most ${MAX_STEPS} steps (flow.step)`);
  const ids = new Set<string>();
  for (const s of flow.steps) {
    if (!s || typeof s !== "object" || typeof s.id !== "string" || !NAME.test(s.id)) { p.push(`steps: each step has an id matching ${NAME.source} (flow.step-id)`); continue; }
    if (ids.has(s.id) || inputIds.has(s.id)) p.push(`steps.${s.id}: id used twice (a step or an input) (flow.step-id)`);
    ids.add(s.id);
  }
  const steps = flow.steps.filter(s => s && typeof s === "object" && typeof s.id === "string");
  // The order of the steps is read from the `after` that are lists of names; another one is said below, at its step.
  const ordered = { steps: steps.map(s => (s.after === undefined || strings(s.after) ? s : { ...s, after: undefined })) };
  const c = cycle(ordered);
  if (c) p.push(`steps: after makes a cycle ${c.join(" → ")} (flow.after-cycle)`);
  const anc = ancestors(ordered);
  const writer = new Map<string, string>();
  for (const s of steps) for (const w of strings(s.writes) ? s.writes : []) {
    if (!NAME.test(w)) p.push(`steps.${s.id}.writes: ${w} must match ${NAME.source} (flow.writes)`);
    else if (inputIds.has(w)) p.push(`steps.${s.id}.writes: ${w} is an input's name (flow.writes)`);
    else if (writer.has(w)) p.push(`steps.${s.id}.writes: ${w} is already written by ${writer.get(w)} (flow.writes)`);
    else writer.set(w, s.id);
  }
  const agents = env.agents ? new Set(env.agents) : null;
  const files = env.files ? new Set(env.files) : null;

  for (const s of steps) {
    const at = `steps.${s.id}`;
    for (const k of Object.keys(s)) if (!STEP_KEYS.has(k)) p.push(`${at}.${k}: unknown key (flow.unknown-key)`);
    if (!isText(s.title)) p.push(`${at}: title must be a text with en (flow.texts)`);
    if (!(STEP_BY as readonly string[]).includes(s.by)) p.push(`${at}: by must be one of ${STEP_BY.join(", ")} (flow.step-by)`);
    if (s.by === "agent") {
      if (typeof s.agent !== "string" || !NAME.test(s.agent)) p.push(`${at}: an agent step names its agent (flow.agent)`);
      else if (agents && !agents.has(s.agent)) p.push(`${at}: agent ${s.agent} is not an agent of the chart ${flow.chart ?? ""} (flow.agent)`.replace("  (", " ("));
      if (s.ask !== undefined) p.push(`${at}: ask is for a human step (flow.ask)`);
      if (s.brief === undefined) p.push(`${at}: an agent step gives its brief (flow.brief)`);
    }
    if (s.by === "script") {
      if (typeof s.run !== "string" || !SCRIPT.test(s.run) || s.run.includes("..")) p.push(`${at}: a script step runs a file of the flow's folder ending in .mjs, .js, .py or .sh (flow.run)`);
      else if (files && !files.has(s.run)) p.push(`${at}: run ${s.run} is not in the flow's folder (flow.run)`);
      if (s.agent !== undefined || s.ask !== undefined) p.push(`${at}: agent and ask are not for a script step (flow.step-by)`);
      if (s.needs !== undefined || s.tools !== undefined) p.push(`${at}: needs and tools are for an agent step (flow.needs)`);
    } else if (s.run !== undefined) p.push(`${at}: run is for a script step (flow.run)`);
    if (s.service !== undefined) {
      if (s.by === "human") p.push(`${at}: a human step calls no service (flow.service)`);
      else if (!serviceIds.has(s.service)) p.push(`${at}: service ${s.service} is not in the flow's services (flow.service)`);
    }
    if (s.emits !== undefined) {
      if (!Array.isArray(s.emits) || !s.emits.length || s.emits.length > MAX_EMITS) p.push(`${at}: emits is a list of 1 to ${MAX_EMITS} events (flow.emits)`);
      for (const [n, e] of (Array.isArray(s.emits) ? s.emits : []).entries()) {
        const ea = `${at}: emits[${n}]`;
        if (!e || typeof e !== "object" || Array.isArray(e)) { p.push(`${ea}: must be { event, data? } (flow.emits)`); continue; }
        for (const k of Object.keys(e)) if (!["$comment", "event", "data"].includes(k)) p.push(`${ea}: unknown key ${k} (flow.emits)`);
        if (!isSayable(e.event)) p.push(`${ea}: event is a chart's event (chart.<chart id>.<name>) or custom.<name>; the events of the catalog are said by the engine (flow.emits)`);
        if (e.data === undefined) continue;
        if (!e.data || typeof e.data !== "object" || Array.isArray(e.data) || Object.keys(e.data).length > MAX_EVENT_KEYS - RUN_FACTS.length) { p.push(`${ea}: data is an object of at most ${MAX_EVENT_KEYS - RUN_FACTS.length} facts (flow.emits)`); continue; }
        for (const [k, v] of Object.entries(e.data)) {
          if (!EVENT_KEY.test(k)) p.push(`${ea}: ${k} is not a fact's name (${EVENT_KEY.source}) (flow.emits)`);
          else if ((RUN_FACTS as readonly string[]).includes(k)) p.push(`${ea}: ${k} is a fact the engine adds itself (flow.emits)`);
          else if (v && typeof v === "object") {
            const from = (v as { from?: unknown }).from;
            const input = typeof from === "string" && Object.hasOwn(flow.inputs ?? {}, from) ? flow.inputs[from] : undefined;
            if (Object.keys(v).length === 1 && typeof from === "string" && from === s.each && !input) continue;   // its item of a list
            if (Object.keys(v).length !== 1 || !input) p.push(`${ea}: ${k} is { from: <an input of the flow> } (flow.emits)`);
            else if (!(input.kind === "text" || input.kind === "choice" || (input.kind === "choices" && s.each === from))) p.push(`${ea}: ${k} takes a text or a choice input, or the input or the list of the step's each (its item); never a file (flow.emits)`);
          } else if (!(typeof v === "boolean" || (typeof v === "number" && Number.isFinite(v)) || (typeof v === "string" && v.length > 0 && v.length <= MAX_EVENT_TEXT))) p.push(`${ea}: ${k} is a text of ${MAX_EVENT_TEXT} characters at most, a number, or true or false (flow.emits)`);
        }
      }
    }
    if (s.retry !== undefined) {
      const r = s.retry;
      if (s.by === "human") p.push(`${at}: retry is for an agent or script step (flow.retry)`);
      else if (!r || !Number.isInteger(r.times) || r.times < 0 || r.times > MAX_RETRIES || (r.wait !== undefined && !stepDuration(r.wait)) || Object.keys(r).some(k => k !== "times" && k !== "wait"))
        p.push(`${at}: retry is { times: 0 to ${MAX_RETRIES}, wait?: 30m }, the wait 24d at most (flow.retry)`);
    }
    if (s.by === "human") {
      if (!(STEP_ASKS as readonly string[]).includes(s.ask as string)) p.push(`${at}: a human step says what it asks: ${STEP_ASKS.join(", ")} (flow.ask)`);
      if (s.agent !== undefined) p.push(`${at}: agent is for an agent step (flow.agent)`);
      if (s.needs !== undefined || s.tools !== undefined) p.push(`${at}: needs and tools are for an agent step (flow.needs)`);
      if (s.to !== undefined && !isText(s.to)) p.push(`${at}: to says who is asked, a text with en (flow.to)`);
      if (s.ask === "review" && !s.verdict) p.push(`${at}: a review says where a no sends the work (verdict.back) (flow.verdict)`);
      if ((s.ask === "files" || s.ask === "text") && !(strings(s.writes) && s.writes.length)) p.push(`${at}: a person who gives files or a text writes them under a name (writes) (flow.writes)`);
      if (s.ask === "pick") {
        const w = typeof s.items === "string" ? writer.get(s.items) : undefined;
        if (typeof s.items !== "string" || !NAME.test(s.items)) p.push(`${at}: a pick names in items what an earlier step writes (flow.pick)`);
        else if (!w) p.push(`${at}: items ${s.items} is written by no step (flow.pick)`);
        else if (!(anc.get(s.id) ?? new Set<string>()).has(w)) p.push(`${at}: items ${s.items}, written by ${w}, which does not come before it (add it to after) (flow.pick)`);
        else {
          const ws = steps.find(x => x.id === w)!;
          if (ws.each && ws.each !== s.each) p.push(`${at}: items ${s.items} is written once per ${ws.each}; the pick must run per ${ws.each} too (flow.pick)`);
        }
        if (!(strings(s.writes) && s.writes.length)) p.push(`${at}: a pick writes what is kept under a name (writes) (flow.pick)`);
        if (s.pick !== undefined) {
          const k = s.pick as unknown as Record<string, unknown>;
          const okMin = k?.min === undefined || (Number.isInteger(k.min) && (k.min as number) >= 0 && (k.min as number) <= MAX_PICK);
          const okMax = k?.max === undefined || (Number.isInteger(k.max) && (k.max as number) >= 1 && (k.max as number) <= MAX_PICK);
          if (!k || typeof k !== "object" || Array.isArray(k) || Object.keys(k).some(x => x !== "min" && x !== "max") || !okMin || !okMax)
            p.push(`${at}: pick is { min?: 0 to ${MAX_PICK}, max?: 1 to ${MAX_PICK} } (flow.pick)`);
          else if (k.min !== undefined && k.max !== undefined && (k.min as number) > (k.max as number)) p.push(`${at}: pick.min is above pick.max (flow.pick)`);
        }
      }
    }
    if (!(s.by === "human" && s.ask === "pick") && (s.items !== undefined || s.pick !== undefined)) p.push(`${at}: items and pick are for a human step that asks pick (flow.pick)`);
    if (s.agreeable !== undefined) {
      if (s.agreeable !== true) p.push(`${at}: agreeable is true, or left out (flow.agreeable)`);
      else if (!(s.by === "human" && s.ask === "review")) p.push(`${at}: agreeable is for a human step that asks review (flow.agreeable)`);
      else {
        const paid = untilNextHuman({ steps }, s.id).filter(x => spendsService(flow, x)).map(x => x.id);
        if (paid.length) p.push(`${at}: agreeable, but its run goes on before the next person into ${paid.join(", ")}, which spends on a paid service (flow.agreeable)`);
      }
    }
    if (s.by !== "human" && s.to !== undefined) p.push(`${at}: to says who is asked, on a human step only (flow.to)`);
    if (s.brief !== undefined) {
      if (typeof s.brief !== "string" || !BRIEF.test(s.brief) || s.brief.includes("..") || s.brief.startsWith("/")) p.push(`${at}: brief must be a relative path to a .md file of the flow's folder (flow.brief)`);
      else if (files && !files.has(s.brief)) p.push(`${at}: brief ${s.brief} is not in the flow's folder (flow.brief)`);
    }
    if (s.after !== undefined) {
      if (!strings(s.after)) p.push(`${at}: after must be a list of step ids (flow.after)`);
      else for (const a of s.after) if (!ids.has(a)) p.push(`${at}: after names an unknown step ${a} (flow.after)`); else if (a === s.id) p.push(`${at}: a step cannot come after itself (flow.after-cycle)`);
    }
    if (s.each !== undefined) {
      const lw = typeof s.each === "string" && !inputIds.has(s.each) ? steps.find(x => x.id === writer.get(s.each!)) : undefined;
      if (inputIds.has(s.each)) { if (inputs![s.each]?.kind !== "choices") p.push(`${at}: each names an input of kind choices, or a list a step writes (flow.each)`); }
      else if (!lw) p.push(`${at}: each names an unknown input or list ${s.each} (flow.each)`);
      else if (!(anc.get(s.id) ?? new Set()).has(lw.id)) p.push(`${at}: each names the list ${s.each}, written by ${lw.id}, which does not come before it (add it to after) (flow.each)`);
      else if (lw.each) p.push(`${at}: each names the list ${s.each}, written once per ${lw.each}: a list is written once (flow.each)`);
      else if (lw.by === "human") p.push(`${at}: each names the list ${s.each}, written by a person: a list is written by an agent or a script (flow.each)`);
    }
    if (s.partial !== undefined && (s.partial !== true || s.each !== undefined || !(strings(s.after) && s.after.some(a => steps.find(x => x.id === a)?.each !== undefined))))
      p.push(`${at}: partial is true, on a step with no each that comes right after a step that has one (flow.partial)`);
    if (s.when !== undefined) {
      if (!s.when || !inputIds.has(s.when.input) || !["given", "absent"].includes(s.when.is)) p.push(`${at}: when is { input: <input id>, is: given | absent } (flow.when)`);
      else if (inputs![s.when.input]?.required !== false) p.push(`${at}: when names an input that is required, so always given (flow.when)`);
    }
    const before = anc.get(s.id) ?? new Set<string>();
    for (const r of strings(s.reads) ? s.reads : s.reads === undefined ? [] : (p.push(`${at}: reads must be a list of names (flow.reads)`), [])) {
      if (inputIds.has(r)) continue;
      const w = writer.get(r);
      if (!w) p.push(`${at}: reads ${r}, which no input or step gives (flow.reads)`);
      else if (!before.has(w)) p.push(`${at}: reads ${r}, written by ${w}, which does not come before it (add it to after) (flow.reads)`);
      else {
        const ws = steps.find(x => x.id === w)!;
        if (ws.each && s.each && ws.each !== s.each) p.push(`${at}: reads ${r}, written once per ${ws.each}, while this step runs once per ${s.each} (flow.each)`);
      }
    }
    if (s.writes !== undefined && !strings(s.writes)) p.push(`${at}: writes must be a list of names (flow.writes)`);
    if (s.verdict !== undefined) {
      const v = s.verdict;
      if (!v || typeof v.back !== "string") p.push(`${at}: verdict is { back: <step id>, max? } (flow.verdict)`);
      else if (!before.has(v.back)) p.push(`${at}: verdict.back ${v.back} must be a step that comes before this one (flow.verdict)`);
      else {
        const b = steps.find(x => x.id === v.back)!;
        if (b.each && b.each !== s.each) p.push(`${at}: verdict.back ${v.back} runs once per ${b.each}; this step must run per ${b.each} too (flow.each)`);
        if (s.each && !inputIds.has(s.each) && b.each !== s.each) p.push(`${at}: runs once per item of the list ${s.each}: its verdict sends the work back to a step of the same list, never to the step that writes the list or one before it (flow.each)`);
        if (b.by === "human" && b.ask === "review") p.push(`${at}: verdict.back cannot send the work back to a review (flow.verdict)`);
      }
      if (v && v.max !== undefined && (!Number.isInteger(v.max) || v.max < 1 || v.max > MAX_ROUNDS)) p.push(`${at}: verdict.max is a whole number from 1 to ${MAX_ROUNDS} (flow.verdict)`);
      if (v && Object.keys(v).some(k => k !== "back" && k !== "max")) p.push(`${at}.verdict: unknown key (flow.unknown-key)`);
    }
    if (s.needs !== undefined && (!strings(s.needs) || s.needs.some(n => !(RUNTIME_CAPABILITIES as readonly string[]).includes(n))))
      p.push(`${at}: needs lists runtime capabilities: ${RUNTIME_CAPABILITIES.join(", ")} (flow.needs)`);
    if (s.tools !== undefined && (!strings(s.tools) || s.tools.some(t => !isAltaTool(t)))) p.push(`${at}: tools lists Alta tools (alta-runtime §6) (flow.tools)`);
    if (s.spends !== undefined && !(STEP_SPENDS as readonly string[]).includes(s.spends)) p.push(`${at}: spends must be one of ${STEP_SPENDS.join(", ")} (flow.spends)`);
    if (s.timeout !== undefined && !stepDuration(s.timeout)) p.push(`${at}: timeout is a duration like 90s, 30m, 2h or 7d, 24d at most (flow.timeout)`);
    p.push(...phoneProblems(flow, s, steps, anc));
    if (s.requires !== undefined) {
      if (s.by !== "agent") p.push(`${at}: requires is for an agent step (flow.requires)`);
      else if (!flow.chart) p.push(`${at}: a step that waits for blocks of a space is in a flow that names its chart (flow.requires)`);
      p.push(...requiresProblems(at, s.requires, blocks, flow.chart));
    }
  }
  for (const o of flow.outputs === undefined ? [] : strings(flow.outputs) ? flow.outputs : (p.push("outputs must be a list of names (flow.outputs)"), []))
    if (!writer.has(o)) p.push(`outputs: ${o} is written by no step (flow.outputs)`);
  const kept = flow.skills === undefined ? [] : strings(flow.skills) ? flow.skills : (p.push("skills must be a list of names (flow.skills)"), []);
  kept.forEach((k, i) => {
    const w = steps.find(s => (s.writes ?? []).includes(k));
    if (!w) p.push(`skills: ${k} is written by no step (flow.skills)`);
    else if (w.each !== undefined) p.push(`skills: ${k} is written once per item by ${w.id}; a skill is one folder, written by a step with no each (flow.skills)`);
    if (kept.indexOf(k) !== i) p.push(`skills: ${k} is listed twice (flow.skills)`);
  });
  return p;
}

/** Warnings of a flow: valid, but probably not what the author meant. */
export function flowWarnings(f: Flow, env: FlowEnv = {}): string[] {
  const w: string[] = [];
  if (!f || !Array.isArray(f.steps)) return w;
  if (f.steps.some(s => s?.by === "agent")) {
    if (!f.chart) w.push("an agent step but no chart: the agents are not checked (flow.chart)");
    else if (!env.agents) w.push(`the agents of the chart ${f.chart} are not known to this check: the agents of the steps are not checked (flow.agent)`);
  }
  if (!env.files) w.push("no folder given: the briefs are not checked (flow.brief)");
  for (const s of f.steps) {
    if (s?.title && !s.title.fr) w.push(`steps.${s.id}: title has no French (flow.texts)`);
    if ((s?.by === "agent" || s?.by === "script") && !s.timeout) w.push(`steps.${s.id}: no timeout; the step fails after 1h by default (flow.timeout)`);
  }
  if (!f.outputs?.length) w.push("no outputs: the run delivers nothing by name (flow.outputs)");
  return w;
}

/** How many steps of `service` may run at the same time (its `limit.atOnce`), or null when the flow sets no limit. */
export function serviceLimit(flow: Flow, service: string | undefined): number | null {
  const n = service ? flow.services?.find(sv => sv.id === service)?.limit?.atOnce : undefined;
  return typeof n === "number" ? n : null;
}
