// alta.spaces/0.1: the spaces of a machine (docs/standards/alta-spaces-0.1.md, RFC 0020). A space is a named partition
// of the machine: its chart instances, its connections, its place to talk. The file `~/.config/alta/spaces.json` is
// written by the server only; this module is the format, pure: the types, `spacesProblems` and `checkSpaces`, the
// scope of a chart and the problems of its `space` field (alta-chart-0.1 §3b), and the names an instance's objects
// take in the runtime (`runtimeName`, `altaServerName`). No disk, no clock, no network.

import { hostProblems } from "../charts/external";
import { CHANNEL_LAYOUTS, KIND_DIRECTIONS, NEED_KINDS, provider, providerDirections, type ChannelLayout, type Direction, type NeedKind } from "../charts/needs";
import { sha256 } from "../platform/sha256";
import { DEFAULT_SPACE, isSpaceId, RESERVED_SPACE_IDS, SPACE_ID } from "./space-id";
import { projectsProblems, type Project } from "../projects/project";

export { DEFAULT_SPACE, isSpaceId, RESERVED_SPACE_IDS, SPACE_ID };

export const SPACES_FORMAT = "alta.spaces/0.1";
/** The most spaces a machine has (open question 7 of RFC 0020). */
export const MAX_SPACES = 16;
export const SPACE_TITLE_MAX = 60;
/** The most channel groups of one space. */
export const MAX_TALK = 4;
/** The most sites one space's browser keeps. */
export const MAX_SPACE_SITES = 64;
/** The words of a chart instance's scope: a space id, or `machine` (installed once per machine, in no space). */
export const MACHINE_SCOPE = "machine";
/** The title the server gives `default` when it writes the file for the first time (the owner may rename it). */
export const DEFAULT_SPACE_TITLE = { en: "This machine", fr: "Cette machine" } as const;

/** The id of a channel group of a space. */
export const TALK_ID = /^[a-z][a-z0-9-]{0,31}$/;
/** Which agents of the space a channel group is for. */
export const TALK_FOR = ["lead", "members", "all"] as const;
export type TalkFor = (typeof TALK_FOR)[number];

export interface Talk { id: string; title: string; provider: string; for: TalkFor }
/**
 * How the space uses a channel provider (RFC 0031 §3): what for (`talk`: the agents talk with the owner there; `read`:
 * they read its messages), and, for a provider that offers several, how its agents are laid out. Written by the server
 * only (`POST /api/spaces/<space>/channels/<provider>`).
 */
export interface SpaceChannel { provider: string; uses: Direction[]; layout?: ChannelLayout }
/** The most channel providers one space says how it uses: one entry per channel provider of the table at most. */
export const MAX_CHANNELS = 8;
/** A site signed in to in the agent's browser (RFC 0038 §2): when, and until when the browser keeps the session (its check's reading). */
export interface SpaceSite { host: string; at: string; expires?: string }
export interface Space {
  id: string;
  /** The owner's own name for it: one line, 1 to 60 characters, shown as written. */
  title: string;
  createdAt: string;
  /** The space's default provider per need kind: read by `bind` before the owner's (alta-chart §4a, rule 4). */
  bindings?: Partial<Record<NeedKind, string>>;
  talk?: Talk[];
  /** How the space uses each channel provider (RFC 0031 §3). */
  channels?: SpaceChannel[];
  sites?: SpaceSite[];
  /** The folders of the owner's, under git, the space works on (RFC 0029 §2): written by the server only. */
  projects?: Project[];
}
export interface Spaces { format: typeof SPACES_FORMAT; spaces: Space[] }

/**
 * The channel group of its space an instance's channel needs go to (RFC 0020 §8): the lead's instance, the first group
 * `for` `lead` or `all`; a member's, the first `for` `members` or `all`. Undefined when the space has none for it.
 */
export function talkFor(talk: readonly Talk[] | undefined, lead: boolean): Talk | undefined {
  return (talk ?? []).find(g => g.for === "all" || g.for === (lead ? "lead" : "members"));
}

/**
 * The release's `talk` (RFC 0020 §8): `<need id>` → `<talk id>` for each channel need bound to the provider of the
 * instance's group. A need bound to another provider (`inbox`, …) keeps no group.
 */
export function talkOfInstance(talk: readonly Talk[] | undefined, lead: boolean, bindings: Readonly<Record<string, { kind: string; provider?: string; status: string }>>): Record<string, string> {
  const g = talkFor(talk, lead);
  if (!g) return {};
  return Object.fromEntries(Object.entries(bindings).filter(([, b]) => b.kind === "channel" && b.provider === g.provider && (b.status === "bound" || b.status === "connect" || b.status === "choose")).map(([n]) => [n, g.id]));
}

/**
 * The release's `talk` after its channel need `need` moved to `provider` (a provider change, RFC 0020 §8): that need
 * goes to the first group of its space for the instance's role (`talkFor`) among the groups of the new provider, and to
 * no group when the space has none of it. The other needs keep theirs.
 */
export function talkAfterChange(talk: readonly Talk[] | undefined, lead: boolean, kept: Readonly<Record<string, string>> | undefined, need: string, provider: string): Record<string, string> {
  const { [need]: _was, ...rest } = kept ?? {};
  const g = talkFor((talk ?? []).filter(x => x.provider === provider), lead);
  return g ? { ...rest, [need]: g.id } : rest;
}

/** The file of a machine where the owner never made a space: `default` alone. */
export const defaultSpaces = (createdAt: string, title: string = DEFAULT_SPACE_TITLE.en): Spaces =>
  ({ format: SPACES_FORMAT, spaces: [{ id: DEFAULT_SPACE, title, createdAt }] });

// ---------------------------------------------------------------- the file

/** One problem of a spaces file; `rule` is `spaces.format` or `spaces.id`. */
export interface SpacesProblem { rule: SpacesRule; field: string; msg: string }
export const SPACES_RULES = ["spaces.format", "spaces.id", "spaces.projects", "spaces.channels"] as const;
export type SpacesRule = (typeof SPACES_RULES)[number];
export const formatSpacesProblem = (p: SpacesProblem) => `${p.field || "document"}: ${p.msg} (${p.rule})`;

const KEYS = {
  file: ["format", "spaces"],
  space: ["id", "title", "createdAt", "bindings", "talk", "channels", "sites", "projects"],
  talk: ["id", "title", "provider", "for"],
  channel: ["provider", "uses", "layout"],
  site: ["host", "at", "expires"],
} as const;

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const isDate = (x: unknown) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}T/.test(x) && !Number.isNaN(Date.parse(x));
/** A title the owner wrote: one line, 1 to `max` characters, not only spaces. */
export const isOneLine = (x: unknown, max = SPACE_TITLE_MAX): x is string =>
  typeof x === "string" && !!x.trim() && [...x].length <= max && !/[\u0000-\u001f\u007f]/.test(x);

/** Why an id cannot name a space, or undefined when it can (the grammar, `--`, a trailing `-`, a reserved word). */
export function spaceIdProblem(id: unknown): string | undefined {
  if (typeof id !== "string" || !SPACE_ID.test(id)) return `a space id is ${SPACE_ID.source}: a lower-case letter, then 1 to 31 lower-case letters, digits or -`;
  if (id.includes("--")) return `${id}: no -- in a space id (it separates a space from a name in the runtime)`;
  if (id.endsWith("-")) return `${id}: a space id does not end with -`;
  if ((RESERVED_SPACE_IDS as readonly string[]).includes(id)) return `${id} is reserved (${RESERVED_SPACE_IDS.join(", ")})`;
  return isSpaceId(id) ? undefined : `${id}: not a space id`;
}

/**
 * Every problem of a spaces file (empty = valid). `home`: the owner's home folder, when known (the server's): a
 * project's path is then checked to be inside it and not in a hidden folder of it.
 */
export function spacesProblems(doc: unknown, { home }: { home?: string } = {}): SpacesProblem[] {
  const out: SpacesProblem[] = [];
  const say = (rule: SpacesRule, field: string, msg: string) => out.push({ rule, field, msg });
  const keys = (o: Record<string, unknown>, allowed: readonly string[], at: string) => {
    for (const k of Object.keys(o)) if (!allowed.includes(k)) say("spaces.format", at ? `${at}.${k}` : k, `unknown key; this object accepts ${allowed.join(", ")}`);
  };
  if (!isObj(doc)) { say("spaces.format", "", `a file ${SPACES_FORMAT} is an object { format, spaces }`); return out; }
  keys(doc, KEYS.file, "");
  if (doc.format !== SPACES_FORMAT) say("spaces.format", "format", `format must be ${SPACES_FORMAT}`);
  if (!Array.isArray(doc.spaces)) { say("spaces.format", "spaces", `a list of 1 to ${MAX_SPACES} spaces, the first "${DEFAULT_SPACE}"`); return out; }
  if (!doc.spaces.length || doc.spaces.length > MAX_SPACES) say("spaces.format", "spaces", `1 to ${MAX_SPACES} spaces`);
  if (doc.spaces.length && (doc.spaces[0] as { id?: unknown })?.id !== DEFAULT_SPACE)
    say("spaces.format", "spaces[0]", doc.spaces.some(s => (s as { id?: unknown })?.id === DEFAULT_SPACE) ? `"${DEFAULT_SPACE}" comes first` : `"${DEFAULT_SPACE}" is missing: it is always the first space`);
  const ids = new Set<string>();
  doc.spaces.forEach((s, i) => {
    const at = `spaces[${i}]`;
    if (!isObj(s)) { say("spaces.format", at, "a space { id, title, createdAt, bindings?, talk?, channels?, sites?, projects? }"); return; }
    keys(s, KEYS.space, at);
    const bad = spaceIdProblem(s.id);
    if (bad) say("spaces.id", `${at}.id`, bad);
    else if (ids.has(s.id as string)) say("spaces.id", `${at}.id`, `${String(s.id)} is listed twice`);
    if (typeof s.id === "string") ids.add(s.id);
    if (!isOneLine(s.title)) say("spaces.format", `${at}.title`, `a title is one line, 1 to ${SPACE_TITLE_MAX} characters`);
    if (!isDate(s.createdAt)) say("spaces.format", `${at}.createdAt`, "an ISO date");
    if (s.bindings !== undefined) {
      if (!isObj(s.bindings)) say("spaces.format", `${at}.bindings`, "{ <need kind>: <provider id> }");
      else for (const [kind, id] of Object.entries(s.bindings)) {
        if (!(NEED_KINDS as readonly string[]).includes(kind)) { say("spaces.format", `${at}.bindings.${kind}`, `${kind} is not a need kind (${NEED_KINDS.join(", ")})`); continue; }
        const p = provider(id);
        if (!p) say("spaces.format", `${at}.bindings.${kind}`, `${String(id)} is not a provider`);
        else if (p.kind !== kind) say("spaces.format", `${at}.bindings.${kind}`, `${String(id)} is a provider of ${p.kind}, not of ${kind}`);
      }
    }
    if (s.talk !== undefined) {
      if (!Array.isArray(s.talk) || !s.talk.length || s.talk.length > MAX_TALK) say("spaces.format", `${at}.talk`, `1 to ${MAX_TALK} channel groups`);
      else {
        const tids = new Set<string>();
        s.talk.forEach((t, j) => {
          const tat = `${at}.talk[${j}]`;
          if (!isObj(t)) { say("spaces.format", tat, "a channel group { id, title, provider, for }"); return; }
          keys(t, KEYS.talk, tat);
          if (typeof t.id !== "string" || !TALK_ID.test(t.id)) say("spaces.format", `${tat}.id`, `a group id is ${TALK_ID.source}`);
          else if (tids.has(t.id)) say("spaces.format", `${tat}.id`, `${t.id} is listed twice`);
          else tids.add(t.id);
          if (!isOneLine(t.title)) say("spaces.format", `${tat}.title`, `a title is one line, 1 to ${SPACE_TITLE_MAX} characters`);
          const p = provider(t.provider);
          if (!p || p.kind !== "channel") say("spaces.format", `${tat}.provider`, `${String(t.provider)} is not a channel provider`);
          if (!(TALK_FOR as readonly unknown[]).includes(t.for)) say("spaces.format", `${tat}.for`, TALK_FOR.join(", "));
        });
      }
    }
    if (s.channels !== undefined) for (const p of channelsProblems(s.channels, `${at}.channels`)) say("spaces.channels", p.field, p.msg);
    if (s.sites !== undefined) {
      if (!Array.isArray(s.sites) || s.sites.length > MAX_SPACE_SITES) say("spaces.format", `${at}.sites`, `a list of ${MAX_SPACE_SITES} sites at most`);
      else {
        const hosts = new Set<string>();
        s.sites.forEach((x, j) => {
          const sat = `${at}.sites[${j}]`;
          if (!isObj(x)) { say("spaces.format", sat, "a site { host, at }"); return; }
          keys(x, KEYS.site, sat);
          const h = typeof x.host === "string" && x.host.startsWith("*.") ? [`${x.host}: one site, no wildcard`] : hostProblems(x.host);
          if (h.length) say("spaces.format", `${sat}.host`, h[0]);
          else if (hosts.has(x.host as string)) say("spaces.format", `${sat}.host`, `${String(x.host)} is listed twice`);
          else hosts.add(x.host as string);
          if (!isDate(x.at)) say("spaces.format", `${sat}.at`, "an ISO date");
          // RFC 0038 §2: until when the agent's browser keeps its session, as its check last read it.
          if (x.expires !== undefined && !isDate(x.expires)) say("spaces.format", `${sat}.expires`, "an ISO date");
        });
      }
    }
  });
  // Its projects (RFC 0029 §2): their ids, titles and paths, and no path of the machine twice or one inside another.
  for (const p of projectsProblems(doc.spaces, { home })) say("spaces.projects", p.field, p.msg);
  return out;
}

/**
 * The problems of a space's `channels` (RFC 0031 §3, rule `spaces.channels`): 1 to 8 entries, each a channel provider of
 * the table once, `uses` 1 or 2 of what that provider can be used for (its `directions`), each once, and `layout` only
 * for a provider that offers layouts, one of them.
 */
export function channelsProblems(list: unknown, at = "channels"): { field: string; msg: string }[] {
  const out: { field: string; msg: string }[] = [];
  const say = (field: string, msg: string) => out.push({ field, msg });
  if (!Array.isArray(list) || !list.length || list.length > MAX_CHANNELS) { say(at, `1 to ${MAX_CHANNELS} channels { provider, uses, layout? }, or left out`); return out; }
  const seen = new Set<string>();
  list.forEach((c, i) => {
    const cat = `${at}[${i}]`;
    if (!isObj(c)) { say(cat, "a channel { provider, uses, layout? }"); return; }
    for (const k of Object.keys(c)) if (!(KEYS.channel as readonly string[]).includes(k)) say(`${cat}.${k}`, `unknown key; this object accepts ${KEYS.channel.join(", ")}`);
    const p = provider(c.provider);
    if (!p || p.kind !== "channel") { say(`${cat}.provider`, `${String(c.provider)} is not a channel provider`); return; }
    if (seen.has(p.id)) say(`${cat}.provider`, `${p.id} is listed twice`);
    seen.add(p.id);
    const can = providerDirections(p.id);
    if (!Array.isArray(c.uses) || !c.uses.length || c.uses.length > KIND_DIRECTIONS.channel.length) say(`${cat}.uses`, `what ${p.id} is used for: 1 or 2 of ${can.join(", ")}`);
    else {
      c.uses.forEach((d, j) => { if (!(can as readonly unknown[]).includes(d)) say(`${cat}.uses[${j}]`, `${String(d)}: ${p.id} is used to ${can.join(" or ")}`); });
      if (new Set(c.uses).size !== c.uses.length) say(`${cat}.uses`, "a use is listed twice");
    }
    if (c.layout !== undefined) {
      if (!p.layouts?.length) say(`${cat}.layout`, `${p.id} has one layout: leave layout out`);
      else if (!(p.layouts as readonly unknown[]).includes(c.layout)) say(`${cat}.layout`, `${String(c.layout)} is not a layout of ${p.id} (${p.layouts.join(", ")})`);
    }
  });
  return out;
}
/** The layouts every channel provider of the table may be given (the closed list): `per-person`, `per-agent`. */
export { CHANNEL_LAYOUTS };

/** Problems of a spaces file, one line each (empty = valid): `<field>: <message> (<rule>)`. */
export function checkSpaces(doc: unknown, o: { home?: string } = {}): string[] {
  return spacesProblems(doc, o).map(formatSpacesProblem);
}

// ---------------------------------------------------------------- scopes and instances

/** Is this the scope of an instance: a space id or `machine`? */
export const isScope = (x: unknown): x is string => x === MACHINE_SCOPE || isSpaceId(x);
/** An instance's id: `<space or machine>/<chart>` (`atelier-nord/social-posts`, `machine/flows-inngest`). */
export const instanceId = (scope: string, chart: string) => `${scope}/${chart}`;
/** The scope and chart of an instance's id, or null. */
export function parseInstanceId(id: unknown): { scope: string; chart: string } | null {
  if (typeof id !== "string") return null;
  const m = /^([a-z][a-z0-9-]{1,31})\/([a-z][a-z0-9-]{1,40})$/.exec(id);
  return m && isScope(m[1]) ? { scope: m[1], chart: m[2] } : null;
}

/** The kinds of chart always installed once per machine. */
export const MACHINE_KINDS = ["system", "runtime", "package", "skill"] as const;
/** The kinds whose default scope is a space. */
export const SPACE_KINDS = ["agent", "team", "bundle"] as const;
export const SCOPES = ["space", "machine", "project"] as const;
/** The kinds that may say the scope `project` (RFC 0029 §3): installed once per project of a space. */
export const PROJECT_KINDS = ["module", "content"] as const;
export type ChartScope = (typeof SCOPES)[number];

/** A chart's `space` field (alta-chart-0.1 §3b). */
export interface ChartSpace {
  scope?: ChartScope;
  /** role → agent id: 1 to 4. */
  roles?: Record<string, string>;
  /** Roles another instance of the same space holds before this one installs. */
  requires?: string[];
  /** Shared MCP servers of the space another instance declares: `mcp:<server>`. */
  uses?: string[];
  /** A role of `roles`: where the machine's main agent holds it, the agent of that role is the main agent (RFC 0032). */
  main?: string;
}
export const SPACE_KEYS = ["$comment", "scope", "roles", "requires", "uses", "main"] as const;
/** The runtime's own main agent, as a holder of a role names it (RFC 0032). */
export const MAIN_AGENT = "main";
/** What the main agent is called when its chart gives it no name and none was chosen. */
export const MAIN_TITLE = Object.freeze({ en: "Main agent", fr: "Agent principal" });

/**
 * The main agent's name (a system chart's `main.name`), in English and French: its words, or the value it names
 * (`"$name"`) as chosen at the install, the same in both languages; else the fixed word.
 */
export function mainName(main: { name?: unknown } | null | undefined, chosen: Record<string, unknown> = {}): { en: string; fr: string } {
  const n = main?.name;
  if (n && typeof n === "object" && typeof (n as any).en === "string" && (n as any).en.trim() && typeof (n as any).fr === "string" && (n as any).fr.trim())
    return { en: (n as any).en, fr: (n as any).fr };
  const ref = typeof n === "string" && /^\$[a-z][a-z0-9-]*$/.test(n) ? chosen[n.slice(1)] : undefined;
  const v = typeof ref === "string" ? ref.trim() : "";
  return v ? { en: v, fr: v } : { ...MAIN_TITLE };
}
/** A role: a word of the author's, or `lead`. */
export const SPACE_ROLE = /^[a-z][a-z0-9-]{1,31}$/;
export const LEAD_ROLE = "lead";
/** Never given as a role: a peer says `member` for "any member" (RFC 0023). */
export const RESERVED_ROLES = ["member"] as const;
export const MAX_ROLES = 4;
/** A `uses` entry: a shared MCP server of the space. */
export const SPACE_USES = /^mcp:([a-z][a-z0-9-]{0,27})$/;
/** MCP servers a machine chart registers for every agent: never named by a chart of space scope (`chart.space-cross`). */
export const MACHINE_MCP = ["gbrain"] as const;
/** The values of a server's `share` (alta-chart §10a). */
export const MCP_SHARES = ["space"] as const;

export const isRole = (r: unknown): r is string =>
  typeof r === "string" && SPACE_ROLE.test(r) && !r.includes("--") && !(RESERVED_ROLES as readonly string[]).includes(r);

/** The machine-wide MCP servers (MACHINE_MCP) an agent of the chart allows (`mcp.<server>.*`). */
export function machineMcpNamed(c: { agents?: unknown }): string[] {
  const named = new Set((Array.isArray(c?.agents) ? c.agents : []).flatMap((a: any) => {
    const list = a?.permissions?.tools?.allow;
    return Array.isArray(list) ? list.flatMap(t => { const m = typeof t === "string" ? /^mcp\.([a-z][a-z0-9-]*)\./.exec(t) : null; return m ? [m[1]] : []; }) : [];
  }));
  return MACHINE_MCP.filter(m => named.has(m));
}

/**
 * A chart's scope: what it says, else `space` for an agent or a team chart that lists no `services`, no `hooks`
 * (one owner per port and label on a machine) and allows no machine-wide MCP server (`gbrain`), and `machine` for
 * every other chart, so that a chart written before spaces stays valid. A system, runtime, package or skill chart is
 * always `machine`.
 */
export function chartScope(c: { kind?: unknown; space?: unknown; services?: unknown; hooks?: unknown; agents?: unknown }): ChartScope {
  const said = isObj(c?.space) ? c.space.scope : undefined;
  if ((MACHINE_KINDS as readonly unknown[]).includes(c?.kind)) return "machine";
  if (said === "space" || said === "machine") return said;
  if (said === "project" && (PROJECT_KINDS as readonly unknown[]).includes(c?.kind)) return "project";
  const listed = (x: unknown) => (Array.isArray(x) ? x.length > 0 : isObj(x) && Object.keys(x).some(k => k !== "$comment"));
  return (SPACE_KINDS as readonly unknown[]).includes(c?.kind) && !listed(c?.services) && !listed(c?.hooks) && machineMcpNamed(c).length === 0 ? "space" : "machine";
}
/** The roles a chart gives its agents (role → agent id), empty when it gives none. */
export const chartRoles = (c: { space?: unknown }): Record<string, string> =>
  (isObj(c?.space) && isObj(c.space.roles) ? Object.fromEntries(Object.entries(c.space.roles).filter(([r, a]) => isRole(r) && typeof a === "string")) as Record<string, string> : {});
/** The role whose agent is the machine's main agent where the main agent holds it (`space.main`, RFC 0032), or null. */
export const chartMainRole = (c: { space?: unknown }): string | null => {
  const r = isObj(c?.space) ? c.space.main : undefined;
  return typeof r === "string" && Object.hasOwn(chartRoles(c), r) ? r : null;
};
/**
 * The roles a system chart's main agent holds in the spaces (`main.roles`, RFC 0032): `{ default: <role> }`, empty when
 * it says none. Only `default` is read: the one space every machine has, whose runtime names are bare like the main agent's.
 */
export function mainRoles(c: { kind?: unknown; main?: unknown } | null | undefined): Record<string, string> {
  if (c?.kind !== "system" || !isObj(c.main) || !isObj((c.main as { roles?: unknown }).roles)) return {};
  const r = ((c.main as { roles: Record<string, unknown> }).roles)[DEFAULT_SPACE];
  return isRole(r) ? { [DEFAULT_SPACE]: r } : {};
}
/**
 * The machine chart's main agent as a holder in the checks of `scope` (RFC 0032 §2): a SpaceChart whose role is held by
 * the agent `main`, or null when no installed machine chart gives its main agent a role there.
 */
export function mainHolder(machineCharts: readonly ({ id: string; kind?: unknown; main?: unknown } | null | undefined)[], scope: string): SpaceChart | null {
  for (const c of machineCharts) {
    const role = c ? mainRoles(c)[scope] : undefined;
    if (c && role) return { id: c.id, space: { roles: { [role]: MAIN_AGENT } } };
  }
  return null;
}
/**
 * The agents of `chart` that are the main agent in a space whose holders are `instances` (RFC 0032 §3): the agent of its
 * `space.main` role when the holder of that role there is the main agent. Empty otherwise.
 */
export function onMainAgents(chart: SpaceChart, instances: readonly SpaceChart[]): string[] {
  const role = chartMainRole(chart);
  if (!role) return [];
  const held = rolesOf(instances.filter(c => c.id !== chart.id))[role];
  return held && held.agent === MAIN_AGENT ? [chartRoles(chart)[role]] : [];
}
/** The roles a chart requires of another instance of its space. */
export const chartRequires = (c: { space?: unknown }): string[] =>
  (isObj(c?.space) && Array.isArray(c.space.requires) ? c.space.requires.filter(isRole) : []);
/** The shared MCP servers a chart uses (`mcp:<server>` → `<server>`). */
export const chartUses = (c: { space?: unknown }): string[] =>
  (isObj(c?.space) && Array.isArray(c.space.uses) ? c.space.uses.flatMap(u => { const m = typeof u === "string" ? SPACE_USES.exec(u) : null; return m ? [m[1]] : []; }) : []);

/** One problem of a chart's `space` (or of what a space bounds), as core/charts/chart.ts writes them. */
export interface ChartSpaceProblem { rule: string; field: string; msg: string }

/**
 * The problems of a chart's `space` field and of what a scope forbids (rules `chart.space`, `chart.space-cross`,
 * `chart.name-dash`). The chart is read loosely: chart.ts checks its other fields.
 */
export function chartSpaceProblems(c: {
  kind?: unknown; space?: unknown; services?: unknown; hooks?: unknown; agents?: unknown; automations?: unknown; mcp?: unknown; flows?: unknown;
}): ChartSpaceProblem[] {
  const out: ChartSpaceProblem[] = [];
  const say = (rule: string, field: string, msg: string) => out.push({ rule, field, msg });
  const agents = Array.isArray(c.agents) ? (c.agents as { id?: unknown; permissions?: { tools?: { allow?: unknown; deny?: unknown } } }[]) : [];
  const agentIds = new Set(agents.map(a => a?.id).filter((x): x is string => typeof x === "string"));
  const hasList = (x: unknown) => (Array.isArray(x) ? x.length > 0 : isObj(x) && Object.keys(x).some(k => k !== "$comment"));
  const machineOnly = (MACHINE_KINDS as readonly unknown[]).includes(c.kind);
  const s = c.space;
  if (s !== undefined) {
    if (!isObj(s)) say("chart.space", "space", "{ scope?, roles?, requires?, uses?, main? }");
    else {
      for (const k of Object.keys(s)) if (!(SPACE_KEYS as readonly string[]).includes(k)) say("chart.space", `space.${k}`, `unknown key ${k}; this object accepts ${SPACE_KEYS.filter(x => x !== "$comment").join(", ")}`);
      if (s.scope !== undefined && !(SCOPES as readonly unknown[]).includes(s.scope)) say("chart.space", "space.scope", `${String(s.scope)} is not a scope (space, machine or project)`);
      else if (s.scope === "project" && !(PROJECT_KINDS as readonly unknown[]).includes(c.kind)) say("chart.space", "space.scope", `a ${String(c.kind)} chart has no project scope: only a ${PROJECT_KINDS.join(" or ")} chart is installed once per project`);
      else if (s.scope === "space") {
        if (machineOnly) say("chart.space", "space.scope", `a ${String(c.kind)} chart is installed once per machine: it has no space scope`);
        if (hasList(c.services)) say("chart.space", "space.scope", "a chart with services is installed once per machine (one owner per port and label)");
        if (hasList(c.hooks)) say("chart.space", "space.scope", "a chart with hooks is installed once per machine");
      }
      const scope = chartScope(c);
      if (scope === "machine") for (const k of ["roles", "requires", "uses", "main"] as const) if (s[k] !== undefined) say("chart.space", `space.${k}`, `a chart of the machine scope has no ${k}: roles, requires and uses are for a chart of space scope`);
      if (s.roles !== undefined) {
        if (!isObj(s.roles)) say("chart.space", "space.roles", "{ <role>: <agent id> }");
        else {
          const entries = Object.entries(s.roles).filter(([k]) => k !== "$comment");
          if (!entries.length || entries.length > MAX_ROLES) say("chart.space", "space.roles", `1 to ${MAX_ROLES} roles`);
          const held = new Map<string, string>();
          for (const [role, agent] of entries) {
            const at = `space.roles.${role}`;
            if (role.includes("--")) say("chart.name-dash", at, `${role}: no -- in a role (it separates a space from a name in the runtime)`);
            else if ((RESERVED_ROLES as readonly string[]).includes(role)) say("chart.space", at, `${role} is reserved: every agent without a role, or with a role other than lead, is a member`);
            else if (!SPACE_ROLE.test(role)) say("chart.space", at, `a role is a word, ${SPACE_ROLE.source}`);
            if (typeof agent !== "string" || !agentIds.has(agent)) say("chart.space", at, `${String(agent)} is not an agent of this chart`);
            else if (held.has(agent)) say("chart.space", at, `${agent} already holds the role ${held.get(agent)}: one role per agent`);
            else held.set(agent, role);
          }
        }
      }
      if (s.requires !== undefined) {
        if (!Array.isArray(s.requires) || !s.requires.length || s.requires.length > MAX_ROLES) say("chart.space", "space.requires", `a list of 1 to ${MAX_ROLES} roles`);
        else {
          const own = isObj(s.roles) ? s.roles : {};
          s.requires.forEach((r, i) => {
            if (!isRole(r)) say("chart.space", `space.requires[${i}]`, `${String(r)}: a role is a word, ${SPACE_ROLE.source}, never member`);
            else if (Object.hasOwn(own, r)) say("chart.space", `space.requires[${i}]`, `${r} is a role this chart holds: it cannot require it of another instance`);
          });
          if (new Set(s.requires).size !== s.requires.length) say("chart.space", "space.requires", "a role is listed twice");
        }
      }
      if (s.main !== undefined && scope !== "machine") {
        if (typeof s.main !== "string" || !isObj(s.roles) || !Object.hasOwn(s.roles, s.main) || s.main === "$comment") say("chart.space", "space.main", `${String(s.main)}: a role of this chart's space.roles, whose agent is the machine's main agent where the main agent holds that role`);
      }
      if (s.uses !== undefined) {
        if (!Array.isArray(s.uses) || !s.uses.length || s.uses.length > 8) say("chart.space", "space.uses", "a list of 1 to 8 shared servers, mcp:<server>");
        else {
          const own = isObj(c.mcp) ? c.mcp : {};
          s.uses.forEach((u, i) => {
            const m = typeof u === "string" ? SPACE_USES.exec(u) : null;
            if (!m) say("chart.space", `space.uses[${i}]`, `${String(u)}: a shared server of the space, mcp:<server>`);
            else if (Object.hasOwn(own, m[1])) say("chart.space", `space.uses[${i}]`, `${m[1]} is a server of this chart's own mcp: it declares it, it does not use it`);
            else if ((MACHINE_MCP as readonly string[]).includes(m[1])) say("chart.space-cross", `space.uses[${i}]`, `${m[1]} is a server of the machine, written by agents of every space: use the space's knowledge tools`);
          });
          if (new Set(s.uses).size !== s.uses.length) say("chart.space", "space.uses", "a server is listed twice");
        }
      }
    }
  }
  // ---- what a scope forbids
  const scope = chartScope(c);
  const mcp = isObj(c.mcp) ? c.mcp : {};
  for (const [id, srv] of Object.entries(mcp)) {
    if (!isObj(srv) || srv.share === undefined) continue;
    if (!(MCP_SHARES as readonly unknown[]).includes(srv.share)) say("chart.space", `mcp.${id}.share`, `${String(srv.share)}: share is "space"`);
    else if (scope !== "space") say("chart.space-cross", `mcp.${id}.share`, "a server is shared by a space only from a chart of space scope");
  }
  if (scope === "space") agents.forEach((a, i) => {
    for (const m of machineMcpNamed({ agents: [a] })) say("chart.space-cross", `agents[${i}].permissions.tools.allow`, `mcp.${m}: a server of the machine, written by agents of every space; a chart of space scope uses the space's knowledge tools`);
  });
  // ---- names: `--` separates a space from a name in the runtime (section 5)
  agents.forEach((a, i) => { if (typeof a?.id === "string" && a.id.includes("--")) say("chart.name-dash", `agents[${i}].id`, `${a.id}: no -- in an agent id`); });
  (Array.isArray(c.automations) ? c.automations as { key?: unknown }[] : []).forEach((a, i) => { if (typeof a?.key === "string" && a.key.includes("--")) say("chart.name-dash", `automations[${i}].key`, `${a.key}: no -- in an automation key`); });
  for (const id of Object.keys(mcp)) if (id.includes("--")) say("chart.name-dash", `mcp.${id}`, `${id}: no -- in an MCP server id`);
  (Array.isArray(c.flows) ? c.flows : []).forEach((f, i) => { if (typeof f === "string" && /^flows\/.*--/.test(f)) say("chart.name-dash", `flows[${i}]`, `${f}: no -- in a flow id`); });
  return out;
}

// ---------------------------------------------------------------- names in the runtime (section 5)

/**
 * The longest runtime name of an agent or an automation key (a runtime's limit on an agent id and a config key), and
 * of an MCP server (a runtime may keep only the first 30 characters of a server's name in its tools' names).
 */
export const RUNTIME_NAME_MAX = 64;
export const RUNTIME_SERVER_MAX = 30;
/** The grammar of an agent's name in the runtime: 64 characters at most, a space id, `--` and the id included. */
export const RUNTIME_AGENT_NAME = /^[a-z][a-z0-9-]{0,63}$/;
/** The runtime name of an instance's Alta server: `alta-` and 10 hex digits. */
export const ALTA_SERVER_NAME = /^alta-[0-9a-f]{10}$/;

/**
 * The runtime name of an object of an instance (an agent, an automation key, an MCP server, a channel group): the id as
 * written in the machine scope and in `default`, `<space>--<id>` in any other space. An automation of a project instance
 * (its scope word `<space>@<project>`, RFC 0047) is `<space>--<project>--<key>`, its space named even when `default`.
 */
export function runtimeName(scope: string, id: string): string {
  if (scope.includes("@")) return `${scope.replace("@", "--")}--${id}`;
  return scope === MACHINE_SCOPE || scope === DEFAULT_SPACE ? id : `${scope}--${id}`;
}
/** The space and id a runtime name says, when it is the name of an object of a space other than `default`; else null. */
export function spaceOfRuntimeName(name: unknown): { space: string; id: string } | null {
  if (typeof name !== "string") return null;
  const i = name.indexOf("--");
  if (i < 0) return null;
  const space = name.slice(0, i), id = name.slice(i + 2);
  return isSpaceId(space) && space !== DEFAULT_SPACE && id && !id.includes("--") ? { space, id } : null;
}
/**
 * The runtime names of an instance that would be too long (RFC 0020 §5): an agent or an automation key over 64
 * characters, an MCP server of the chart over 30, once `<space>--` is put before it. Empty in the machine scope and in
 * `default` (the ids as written fit). The install of such an instance is refused (`NameTooLong`): a shorter space id.
 */
export function runtimeNamesTooLong(scope: string, c: { agents?: unknown; automations?: unknown; mcp?: unknown }): { kind: "agent" | "automation" | "mcp"; id: string; name: string; max: number }[] {
  if (scope === MACHINE_SCOPE || scope === DEFAULT_SPACE) return [];
  const out: { kind: "agent" | "automation" | "mcp"; id: string; name: string; max: number }[] = [];
  const check = (kind: "agent" | "automation" | "mcp", id: unknown, max: number) => {
    if (typeof id !== "string" || !id) return;
    const name = runtimeName(scope, id);
    if (name.length > max) out.push({ kind, id, name, max });
  };
  for (const a of Array.isArray(c.agents) ? c.agents : []) check("agent", (a as { id?: unknown })?.id, RUNTIME_NAME_MAX);
  for (const a of Array.isArray(c.automations) ? c.automations : []) check("automation", (a as { key?: unknown })?.key, RUNTIME_NAME_MAX);
  if (c.mcp && typeof c.mcp === "object" && !Array.isArray(c.mcp)) for (const id of Object.keys(c.mcp)) check("mcp", id, RUNTIME_SERVER_MAX);
  return out;
}
/**
 * A proof of an instance's part, as the runtime holds its objects (RFC 0020 §5): `agent { id }`, `automation { key }`,
 * `mcp { server }` and the agent of `skill { name, agent }` name the runtime name in a space other than `default` (an `all` list, each of its checks).
 * Any other check, and every check in the machine scope and in `default`, is returned as it is.
 */
export function runtimeCheck<K extends { type?: unknown }>(scope: string | undefined, k: K): K {
  if (!scope || scope === MACHINE_SCOPE || scope === DEFAULT_SPACE || !k || typeof k !== "object") return k;
  const x = k as K & { id?: unknown; key?: unknown; server?: unknown; of?: unknown };
  const named = (v: unknown) => (typeof v === "string" && v && !spaceOfRuntimeName(v) ? runtimeName(scope, v) : v);
  if (x.type === "agent") return { ...x, id: named(x.id) };
  if (x.type === "automation") return { ...x, key: named(x.key) };
  if (x.type === "mcp") return { ...x, server: named(x.server) };
  // A skill given to an agent of the instance is read in that agent's own skills.
  if (x.type === "skill" && (x as { agent?: unknown }).agent !== undefined) return { ...x, agent: named((x as { agent?: unknown }).agent) };
  // A flow an instance added is kept under its key `<space>--<flow>` (RFC 0020 §7).
  if (x.type === "flow") return { ...x, id: named(x.id) };
  // A check that reads an instance's record reads the one of this space (its result is keyed apart from default's).
  if (x.type === "chart" || x.type === "need" || x.type === "alta-mcp") return (x as { space?: unknown }).space === undefined ? { ...x, space: scope } : k;
  if (x.type === "all" && Array.isArray(x.of)) return { ...x, of: x.of.map(c => runtimeCheck(scope, c)) };
  return k;
}
/**
 * A proof of an instance whose agents in `onMain` are the main agent (RFC 0032 §3): `agent { id }` and the agent of
 * `skill { agent }` read `main` (each check of an `all` too). Any other check is returned as it is.
 */
export function onMainCheck<K extends { type?: unknown }>(onMain: readonly string[] | undefined, k: K): K {
  if (!onMain?.length || !k || typeof k !== "object") return k;
  const x = k as K & { id?: unknown; agent?: unknown; of?: unknown };
  if (x.type === "agent" && typeof x.id === "string" && onMain.includes(x.id)) return { ...x, id: MAIN_AGENT };
  if (x.type === "skill" && typeof x.agent === "string" && onMain.includes(x.agent)) return { ...x, agent: MAIN_AGENT };
  if (x.type === "all" && Array.isArray(x.of)) return { ...x, of: x.of.map(c => onMainCheck(onMain, c)) };
  return k;
}
/**
 * The key of an instance's proof or part in the guard's state and in a round (`<chart>/<local>`, RFC 0020 §5): bare in
 * the machine scope and in `default`, as before spaces; `<space>/<chart>/<local>` in another space, so that two
 * instances of one chart never share a reading, an incident or a failure count.
 */
export function guardKey(scope: string | undefined, chart: string, local: string): string {
  return !scope || scope === MACHINE_SCOPE || scope === DEFAULT_SPACE ? `${chart}/${local}` : `${scope}/${chart}/${local}`;
}
/** The runtime name of the Alta server of one instance: `alta-` and the first 10 hex digits of sha256("<scope>/<chart>"). */
export function altaServerName(scope: string, chart: string): string {
  return `alta-${sha256(instanceId(scope, chart)).slice(0, 10)}`;
}

// ---------------------------------------------------------------- the instances of one space (sections 3, 4 and 9)

/**
 * The refusals of a route about a space or an instance (409 or 400, `reason`): a space not named on a machine of two
 * spaces or more, a space id taken, a role another instance holds, a role another instance requires, a shared server
 * declared another way, a scope changed by an upgrade; a machine of 16 spaces, a space whose instances are not removed
 * yet, a removal of `default`; a runtime name of the instance too long for the runtime (`runtimeNamesTooLong`).
 */
export const SPACE_REFUSALS = ["SpaceMissing", "SpaceExists", "SpacesFull", "RoleTaken", "RoleNeeded", "ConnectionDiffers", "ScopeChanged", "InstancesLeft", "DefaultSpace", "NameTooLong", "TalkExists", "TalkFull", "TalkUnsupported", "MainChanged",
  // A space's projects (RFC 0029 §2, §3): a project id taken, 32 projects, a path registered (or inside or around one),
  // a path refused (the home, a hidden folder of it, a link, outside the home, no .git), a project chart without its project.
  "ProjectExists", "ProjectsFull", "ProjectPathTaken", "ProjectPathRefused", "ProjectMissing"] as const;
export type SpaceRefusal = (typeof SPACE_REFUSALS)[number];

/** What these functions read of a chart. */
export type SpaceChart = { id: string; kind?: unknown; space?: unknown; mcp?: unknown };

/** The holder of each role in a space (role → { chart, agent }), from its instances' charts; the first holder wins. */
export function rolesOf(instances: readonly SpaceChart[]): Record<string, { chart: string; agent: string }> {
  const out: Record<string, { chart: string; agent: string }> = {};
  for (const c of instances) for (const [role, agent] of Object.entries(chartRoles(c))) if (!Object.hasOwn(out, role)) out[role] = { chart: c.id, agent };
  return out;
}

/** The roles `chart` would take that another instance of the space already holds (`RoleTaken`, before anything is written). */
export function rolesTaken(chart: SpaceChart, instances: readonly SpaceChart[]): { role: string; chart: string; agent: string }[] {
  const held = rolesOf(instances.filter(c => c.id !== chart.id));
  // A role held by the machine's main agent is not taken from a chart that lends its agent to it (`space.main`, RFC 0032).
  const lent = chartMainRole(chart);
  return Object.keys(chartRoles(chart)).filter(r => Object.hasOwn(held, r) && !(r === lent && held[r].agent === MAIN_AGENT)).map(r => ({ role: r, ...held[r] }));
}

/** The roles `chart` requires that no other instance of the space holds (`Blocked`, reason `RoleMissing`). */
export function rolesMissing(chart: SpaceChart, instances: readonly SpaceChart[]): string[] {
  const held = rolesOf(instances.filter(c => c.id !== chart.id));
  return chartRequires(chart).filter(r => !Object.hasOwn(held, r));
}

/** The instances that require a role `chart` holds and that no other instance holds (`RoleNeeded`: removing it is refused). */
export function rolesNeeded(chart: SpaceChart, instances: readonly SpaceChart[]): { chart: string; role: string }[] {
  const others = instances.filter(c => c.id !== chart.id);
  const own = Object.keys(chartRoles(chart));
  const still = rolesOf(others);
  return others.flatMap(c => chartRequires(c).filter(r => own.includes(r) && !Object.hasOwn(still, r)).map(role => ({ chart: c.id, role })));
}

/** The shared servers `chart` uses that no other instance of the space declares with `share: "space"` (`ConnectionMissing`). */
export function connectionsMissing(chart: SpaceChart, instances: readonly SpaceChart[]): string[] {
  const shared = new Set(instances.filter(c => c.id !== chart.id).flatMap(c => Object.entries(isObj(c.mcp) ? c.mcp : {}).filter(([, s]) => isObj(s) && s.share === "space").map(([id]) => id)));
  return chartUses(chart).filter(s => !shared.has(s));
}

/** `ScopeChanged` when a new version of a chart says another scope than the installed one (remove, then install). */
export const scopeChanged = (old: Parameters<typeof chartScope>[0], next: Parameters<typeof chartScope>[0]): boolean => chartScope(old) !== chartScope(next);

/** The shared servers `chart` declares that another instance of the space declares another way (`ConnectionDiffers`). */
export function connectionsDiffer(chart: SpaceChart, instances: readonly SpaceChart[]): { server: string; chart: string }[] {
  const shape = (s: Record<string, unknown>) => JSON.stringify(["from", "args", "env", "headers", "secrets"].map(k => s[k] ?? null));
  const mine = Object.entries(isObj(chart.mcp) ? chart.mcp : {}).filter(([, s]) => isObj(s) && s.share === "space") as [string, Record<string, unknown>][];
  return instances.filter(c => c.id !== chart.id).flatMap(c => {
    const theirs = isObj(c.mcp) ? c.mcp : {};
    return mine.filter(([id, s]) => isObj(theirs[id]) && (theirs[id] as Record<string, unknown>).share === "space" && shape(theirs[id] as Record<string, unknown>) !== shape(s)).map(([server]) => ({ server, chart: c.id }));
  });
}

/** The space id an event or an instance pattern takes in a JSON Schema (the grammar, no `--`, no `-` at the end, not reserved). */
export const SPACE_ID_PATTERN = `^(?!(?:${RESERVED_SPACE_IDS.join("|")})$)(?!.*--)[a-z][a-z0-9-]{0,30}[a-z0-9]$`;
