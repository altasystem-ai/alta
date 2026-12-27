// The connections of a machine and its first setup, in alta.system/1 (docs/standards/alta-system-1.md §3b and §3c,
// RFC 0031 §4 and §5). Pure: the shapes, the closed lists, the rows the server builds from the release records, the
// spaces file and the catalog (`connectionRows`), the setup's state (`setupState`), the connection a todo is about
// (`todoConnection`) and the problems of both (`connectionsProblems`, `setupProblems`, called by `systemProblems`).
// A page reads these rows; it never computes what is connected.

import { CHART_ID } from "../charts/catalog";
import { KIND_DIRECTIONS, PROVIDERS, providerConnection, provider, CONNECTION_KINDS, DIRECTIONS, type ConnectionKind, type Direction, type NeedKind, type Provider } from "../charts/needs";
import type { Connects } from "../charts/connects";
import { isSpaceId, MACHINE_SCOPE } from "../spaces/spaces";
import { DEFAULT_SPACE } from "../spaces/space-id";
import { signinsProblems, type ConnectionSignin } from "./signins";
import { accountsProblems, type Account } from "./accounts";

type Text = { en: string; fr: string };
type Health = "healthy" | "progressing" | "degraded" | "missing" | "unknown";

/** Where a connection stands: in use on this machine, offered here, or announced. */
export const CONNECTION_STATUSES = ["connected", "available", "soon"] as const;
export type ConnectionStatus = (typeof CONNECTION_STATUSES)[number];
/** What a person still does before a channel is in use: the bot answers its service, nobody is paired on it yet. */
export const CONNECTION_WAITS = ["pairing"] as const;
export type ConnectionWait = (typeof CONNECTION_WAITS)[number];
/** Who set a connection up when it is not a chart: the owner by hand, or the first setup (the system chart). */
export const CONNECTION_FROM = ["owner", "setup"] as const;
/**
 * A connection's id: `provider/<provider id>` (a provider of the table), `chart/<chart id>` (a connector chart; in a
 * space, `chart/<chart id>@<space>`) or `sites/<space>` (the sites a space's browser is signed in to).
 */
export const CONNECTION_ID = /^(?:provider\/[a-z][a-z0-9-]{0,31}|chart\/[a-z][a-z0-9-]{1,40}(?:@[a-z][a-z0-9-]{1,31})?|sites\/[a-z][a-z0-9-]{1,31})$/;
/** An instance a connection is used by: `<space or machine>/<chart>`, or `<space>/<chart>@<project>`. */
export const INSTANCE_REF = /^[a-z][a-z0-9-]{1,31}\/[a-z][a-z0-9-]{1,40}(?:@[a-z][a-z0-9-]{1,31})?$/;
export const DETAIL_MAX = 160;

export interface SystemConnection {
  id: string;
  kind: ConnectionKind;
  /** A provider of the table (`provider/<id>`). */
  provider?: string;
  /** A connector chart (`chart/<id>`). */
  chart?: string;
  title: Text;
  /** What it can be used for, and what it is used for on this machine (`uses` within `can`). */
  directions: { can: Direction[]; uses: Direction[] };
  status: ConnectionStatus;
  /** A channel whose bot answers and that waits for a person (CONNECTION_WAITS). Never with a health that is healthy. */
  waits?: ConnectionWait;
  /** Connected only: the worst health of what it serves (its connection objects, or the connector's release). */
  health?: Health;
  reason?: string;
  /** Connected only: who set it up: `owner`, `setup`, or the id of the chart that brought it. */
  from?: string;
  /** The instances that use it: bound to the provider, or requiring the connector. Empty when none. */
  usedBy: string[];
  /** The space it belongs to: a connector installed in a space, a space's sites. */
  space?: string;
  /** One sentence of the server about it: never a secret, a token, an address or a destination. */
  detail?: Text;
  /** Connected only: the sign-ins that keep it, their state and how to sign in again (RFC 0038 §3, core/system/signins.ts). */
  signins?: ConnectionSignin[];
  /** An account's logins, in their order of use (RFC 0039 §1, core/system/accounts.ts). */
  accounts?: Account[];
}

/** The first setup of the machine (the first install of its system chart). */
export interface SystemSetup { done: boolean; at?: string; steps: number; left: number; /** Its lines in the background still go on. */ behind?: true }

const t = (en: string, fr: string): Text => ({ en, fr });
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const isText = (x: unknown): x is Text => isObj(x) && typeof x.en === "string" && !!x.en.trim() && typeof x.fr === "string" && !!x.fr.trim();

/** An instance's reference, as `usedBy` lists it. */
export const instanceRef = (r: { space: string; chart: string; project?: string }) => `${r.space}/${r.chart}${r.project ? `@${r.project}` : ""}`;
/** The id of a provider's connection, a connector chart's (in a space: `@<space>`), a space's sites. */
export const providerConnectionId = (p: string) => `provider/${p}`;
export const chartConnectionId = (chart: string, space?: string) => `chart/${chart}${space && space !== "machine" ? `@${space}` : ""}`;
export const sitesConnectionId = (space: string) => `sites/${space}`;

// ---------------------------------------------------------------- the words of the server

const WORDS = {
  local: t("On this machine: nothing leaves it.", "Sur cette machine : rien n'en sort."),
  sitesTitle: t("Sites of the agents' browser", "Sites du navigateur des agents"),
  sites: (n: number) => (n === 1 ? t("1 site.", "1 site.") : t(`${n} sites.`, `${n} sites.`)),
};

/** The server's sentence about a provider: only one that runs on the machine has one (nothing leaves it). */
export function providerDetail(p: Provider): Text | undefined {
  return p.local || !p.service ? WORDS.local : undefined;
}

// ---------------------------------------------------------------- the rows

/** A release as `connectionRows` reads it. `needs`: the health of each of its connection objects, by need id. */
export interface ConnRelease {
  chart: string; space: string; project?: string;
  /** Its chart is the system chart (kind `system`): what it binds was set by the first setup. */
  system?: boolean;
  title?: Text; summary?: Text;
  connects?: Connects;
  /** The ids of its `requires.charts` that hold for its values (`requiredCharts`). */
  requires?: string[];
  /** need id → provider id (its record's bindings; `none` and unknown ids are skipped). */
  bindings?: Record<string, string>;
  health: Health; reason?: string;
  needs?: Record<string, { health: Health; reason?: string }>;
}
export interface ConnInput {
  releases: readonly ConnRelease[];
  /** The catalog's connector charts (installed or not). */
  catalog: readonly { id: string; title: Text; summary?: Text; connects: Connects; soon?: boolean }[];
  /** The spaces file's spaces: their default providers, how many sites their browser keeps. */
  spaces: readonly { id: string; bindings?: Partial<Record<NeedKind, string>>; sites?: number }[];
  /** Can this machine take this provider (`hostCarries`, not opt-in unless turned on)? Absent: every provider. */
  carries?: (p: Provider) => boolean;
  /** Is this account's sign-in in place on the machine, or this channel's account held by it (its proof as last read, RFC 0038 §5)? Absent: none is. */
  signedIn?: (providerId: string) => boolean;
  /** Does this channel's bot answer while nobody is paired on it yet, as last read (`channelToPair`)? Absent: none does. */
  toPair?: (providerId: string) => boolean;
  /** The health of a channel the machine holds and no chart is bound to (its proof, which the system chart carries). Absent: none is said. */
  held?: (providerId: string) => { health: Health; reason?: string } | undefined;
  /** An account's logins in their order (RFC 0039 §1, `accountsOf`). Absent: the runtime keeps none of this AI's; empty: none yet. */
  accounts?: (providerId: string) => Account[] | undefined;
}

const HEALTH_ORDER: readonly Health[] = ["degraded", "missing", "progressing", "unknown", "healthy"];
const worst = (xs: readonly { health: Health; reason?: string }[]) => {
  for (const h of HEALTH_ORDER) { const x = xs.find(y => y.health === h); if (x) return x; }
  return undefined;
};
const KIND_ORDER: Record<ConnectionKind, number> = { channel: 0, source: 1, account: 2, machine: 3 };
const STATUS_ORDER: Record<ConnectionStatus, number> = { connected: 0, available: 1, soon: 2 };

/**
 * The document's `connections` (RFC 0031 §4), one row per known connection, channels then sources then accounts then
 * the parts of the machine, the
 * connected first, then the available, then those to come; providers in the table's order, charts by id:
 * - a provider of the table bound by a release: `connected`, used by the
 *   instances bound to it, set up by `setup` when the system chart binds it, else by the `owner` when a space's
 *   `bindings` name it, else by the first chart bound to it; its health the worst of the connection
 *   objects bound to it;
 * - an account bound by none whose sign-in is in place (`signedIn`), or a channel bound by none whose account the
 *   machine holds: `connected`, set up by the `owner`, used by none; a channel's health is its proof's (`held`);
 * - a channel whose bot answers with nobody paired on it yet says what it `waits` for, bound or not;
 * - a provider of the table bound by none: `available`, when this machine can take it (`carries`): an account to
 *   connect, a part of the machine to use (Settings › This Mac);
 * - a provider that is the absence of a service (`none`) is never listed; one bound beside a provider of the same sign-in
 *   (Voyage AI ranks what it indexes) is said by that one's row;
 * - a provider a connector chart puts on the machine (its row's `chart`) is that chart's row, never one of its own;
 * - a connector chart installed (a release whose chart says `connects`): `connected`, one row per instance, its health
 *   the release's, used by the instances that require it or are bound to a provider it puts on the machine (in its
 *   space, or anywhere for one of the machine scope),
 *   set up by the first of them (`setup` for the system chart), else by the `owner`;
 * - a connector chart of the catalog with no release: `available`, or `soon` when announced;
 * - the sites a space's browser is signed in to: a `source` that reads, `connected`, set up by the `owner`, used by the
 *   space's instances bound to a browser.
 */
export function connectionRows(input: ConnInput): SystemConnection[] {
  const out: SystemConnection[] = [];
  const rels = input.releases;
  const ref = instanceRef;
  // A provider that a connector chart puts on the machine (its `chart`: the voice of local-voice) is that chart's row.
  const viaChart = (p: Provider) => !!p.chart && (input.catalog.some(c => c.id === p.chart) || rels.some(r => r.chart === p.chart && r.connects));
  // ---- providers of the table
  // One account per sign-in (RFC 0038 §5): the OpenAI key serves its embeddings, voice and transcription; a provider
  // bound by none whose sign-in another row already shows is not listed again.
  const toolOf = (p: Provider) => (p.signins[0] ? `${p.signins[0].use}:${String(p.signins[0].args.tool ?? p.id)}` : undefined);
  const isBound = (p: Provider) => rels.some(r => Object.values(r.bindings ?? {}).includes(p.id));
  const shown = new Set(PROVIDERS.filter(p => providerConnection(p.id) === "account" && isBound(p)).map(toolOf).filter(Boolean));
  for (const p of PROVIDERS) {
    // Having no such service is not a connection.
    if (viaChart(p) || p.none) continue;
    const tool = providerConnection(p.id) === "account" && !isBound(p) ? toolOf(p) : undefined;
    if (tool && shown.has(tool)) continue;
    // Bound beside a provider of the same sign-in (Voyage AI ranks the memory it indexes): that one's row says it.
    if (p.beside && PROVIDERS.some(x => x !== p && x.kind === p.beside!.kind && isBound(x) && toolOf(x) !== undefined && toolOf(x) === toolOf(p))) continue;
    if (tool) shown.add(tool);
    const kind = providerConnection(p.id)!;
    const bound = rels.filter(r => Object.values(r.bindings ?? {}).includes(p.id));
    const byOwner = input.spaces.some(s => s.bindings?.[p.kind] === p.id);
    const detail = providerDetail(p);
    const base = { id: providerConnectionId(p.id), kind, provider: p.id, title: { en: (p.label as Text).en, fr: (p.label as Text).fr }, ...(detail ? { detail } : {}) };
    // An account's logins, once it is connected (RFC 0039 §1).
    // A list, even empty, says the runtime keeps this AI's logins: it is connected only with one of them, whatever a
    // sign-in of another program says (Codex signed in is not a login the agents can use).
    const logins = kind === "account" ? input.accounts?.(p.id) : undefined;
    const kept = Array.isArray(logins);
    const acc = kept ? { accounts: logins } : {};
    const waits = kind === "channel" && input.toPair?.(p.id) ? { waits: "pairing" as const } : {};
    if (bound.length) {
      const objs = bound.flatMap(r => Object.entries(r.bindings ?? {}).filter(([, v]) => v === p.id).map(([n]) => r.needs?.[n]).filter((x): x is { health: Health; reason?: string } => !!x));
      const w = worst(objs);
      const from = bound.some(r => r.system) ? "setup" : byOwner ? "owner" : [...bound].sort((a, b) => (a.chart < b.chart ? -1 : 1))[0].chart;
      out.push({ ...base, directions: { can: [], uses: [] }, status: "connected",
        ...(w ? { health: w.health, ...(w.reason ? { reason: w.reason } : {}) } : {}), from, usedBy: [...new Set(bound.map(ref))].sort(), ...acc, ...(w?.health === "healthy" ? {} : waits) });
    } else if ((kind === "account" || kind === "channel") && (kept ? logins.length > 0 : !!input.signedIn?.(p.id))) {
      // Signed in from System, used by no chart yet (RFC 0038 §5); an account the runtime holds logins of (RFC 0039
      // §1), whatever a proof of Alta says; a channel the machine holds that no agent talks on.
      const h = kind === "channel" ? input.held?.(p.id) : undefined;
      out.push({ ...base, directions: { can: [], uses: [] }, status: "connected", ...(h ? { health: h.health, ...(h.reason ? { reason: h.reason } : {}) } : {}), from: "owner", usedBy: [], ...acc });
    } else if (!input.carries || input.carries(p)) {
      // Not used yet: an account to connect, a part of the machine to choose (Settings › This Mac).
      out.push({ ...base, directions: { can: [], uses: [] }, status: "available", usedBy: [], ...waits, ...acc });
    }
  }
  // ---- connector charts: installed, then the catalog's others. A chart that puts a provider of the table on the
  // machine (local-voice) is in that provider's section, whatever an older copy of it declared.
  const kindOfChart = (chart: string, declared: ConnectionKind): ConnectionKind => {
    const p = PROVIDERS.find(x => x.chart === chart);
    return p ? providerConnection(p.id)! : declared;
  };
  const installed = rels.filter(r => r.connects);
  for (const r of installed) {
    const mine = PROVIDERS.filter(p => p.chart === r.chart).map(p => p.id);
    const users = rels.filter(u => u !== r && (r.space === "machine" || u.space === r.space)
      && ((u.requires ?? []).includes(r.chart) || Object.values(u.bindings ?? {}).some(v => mine.includes(v))));
    const first = [...users].sort((a, b) => (a.chart < b.chart ? -1 : 1))[0];
    const can = [...(r.connects!.directions ?? [])];
    out.push({ id: chartConnectionId(r.chart, r.space), kind: kindOfChart(r.chart, r.connects!.kind), chart: r.chart, title: r.title ?? t(r.chart, r.chart), directions: { can, uses: can },
      status: "connected", health: r.health, ...(r.reason ? { reason: r.reason } : {}), from: !first ? "owner" : first.system ? "setup" : first.chart,
      usedBy: [...new Set(users.map(ref))].sort(), ...(r.space !== "machine" ? { space: r.space } : {}), ...(isText(r.summary) ? { detail: r.summary } : {}) });
  }
  for (const c of [...input.catalog].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    if (installed.some(r => r.chart === c.id)) continue;
    const can = [...(c.connects.directions ?? [])];
    out.push({ id: chartConnectionId(c.id), kind: kindOfChart(c.id, c.connects.kind), chart: c.id, title: c.title, directions: { can, uses: [] }, status: c.soon ? "soon" : "available", usedBy: [], ...(isText(c.summary) ? { detail: c.summary } : {}) });
  }
  // ---- the sites of each space's browser
  for (const s of input.spaces) {
    if (!s.sites) continue;
    // A chart of the machine scope keeps its sites in `default` (core/system/signins.ts sitesSpace).
    const users = rels.filter(r => (r.space === MACHINE_SCOPE ? DEFAULT_SPACE : r.space) === s.id && Object.values(r.bindings ?? {}).some(v => provider(v)?.kind === "browser"));
    out.push({ id: sitesConnectionId(s.id), kind: "source", title: WORDS.sitesTitle, directions: { can: ["read"], uses: ["read"] }, status: "connected", from: "owner",
      usedBy: [...new Set(users.map(ref))].sort(), space: s.id, detail: WORDS.sites(s.sites) });
  }
  const order = (c: SystemConnection) => PROVIDERS.findIndex(p => p.id === c.provider);
  return out.map((c, i) => ({ c, i })).sort((a, b) => KIND_ORDER[a.c.kind] - KIND_ORDER[b.c.kind] || STATUS_ORDER[a.c.status] - STATUS_ORDER[b.c.status]
    || (a.c.provider && b.c.provider ? order(a.c) - order(b.c) : a.c.provider ? -1 : b.c.provider ? 1 : a.i - b.i)).map(x => x.c);
}

/**
 * The connection a todo is about (RFC 0031 §4), or undefined: the connector's own row for a todo of a connector chart;
 * else the provider of a sign-in step of the table (`signin-need-telegram`), or of the need a `need-<id>` or
 * `part-bind-need-<id>` step names (its release's binding). Only an id of `rows`.
 */
export function todoConnection(todo: { chart: string; space: string; step: string }, release: { connects?: Connects; bindings?: Record<string, string> } | undefined, rows: readonly { id: string }[]): string | undefined {
  const has = (id: string) => (rows.some(r => r.id === id) ? id : undefined);
  if (release?.connects) return has(chartConnectionId(todo.chart, todo.space));
  const signin = /^signin-(.+)$/.exec(todo.step)?.[1];
  if (signin) { const ps = PROVIDERS.filter(x => x.signins.some(s => s.id === signin)); return ps.map(p => has(providerConnectionId(p.id))).find(x => x); }
  const need = /^(?:part-bind-)?need-(.+)$/.exec(todo.step)?.[1];
  const p = need ? release?.bindings?.[need] : undefined;
  return p && provider(p) ? has(providerConnectionId(p)) : undefined;
}

/**
 * The first setup (RFC 0031 §5): `steps` the parts of the system chart's install (its own `parts` whose `when` holds),
 * `left` those whose condition in its release record is not `Ready` (all of them with no release). `done` once every
 * part was `Ready` at once and the setup screen waits for no other line of its install (`going`: the automations, the
 * voice), kept from then on (`doneAt`: when the server first saw it, kept in its state); `at` that moment.
 */
export function setupState({ parts, doneAt, going = false, now }: { parts: readonly { ready: boolean }[]; doneAt?: string; going?: boolean; now: string }): SystemSetup {
  const steps = parts.length, left = parts.filter(p => !p.ready).length;
  if (doneAt) return { done: true, at: doneAt, steps, left };
  if (steps > 0 && left === 0 && !going) return { done: true, at: now, steps, left };
  return { done: false, steps, left };
}

// ---------------------------------------------------------------- problems

export interface ConnProblem { rule: "system.connection" | "system.setup" | "system.key" | "system.status"; field: string; msg: string }
const CONN_KEYS = ["id", "kind", "provider", "chart", "title", "directions", "status", "waits", "health", "reason", "from", "usedBy", "space", "detail", "signins", "accounts"] as const;
const SETUP_KEYS = ["done", "at", "steps", "left", "behind"] as const;
const isDate = (x: unknown) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}T/.test(x) && !Number.isNaN(Date.parse(x));
/** A detail that would carry what the document never holds: an address, an e-mail, a link, a token-like word. */
const LEAKY = /@|:\/\/|\b(?=[A-Za-z0-9_-]*\d)(?=[A-Za-z0-9_-]*[A-Za-z])[A-Za-z0-9_-]{20,}\b|\b\d{6,}\b/;

/**
 * The problems of the document's `connections` (rule `system.connection`; `system.key` for an unknown key,
 * `system.status` for a closed list). `spaces`: the document's space ids; `instances`: its releases' references;
 * `healths`, `reasons`: the closed lists of the document.
 */
export function connectionsProblems(list: unknown, ctx: { spaces: ReadonlySet<string>; instances: ReadonlySet<string>; healths: readonly string[]; reasons: readonly string[] }): ConnProblem[] {
  const out: ConnProblem[] = [];
  const say = (rule: ConnProblem["rule"], field: string, msg: string) => out.push({ rule, field, msg });
  if (!Array.isArray(list)) { say("system.connection", "connections", "a list of the machine's connections, possibly empty"); return out; }
  const ids = new Set<string>();
  list.forEach((c, i) => {
    const at = `connections[${i}]`;
    if (!isObj(c)) { say("system.connection", at, "{ id, kind, provider? | chart?, title, directions, status, usedBy, … }"); return; }
    for (const k of Object.keys(c)) if (!(CONN_KEYS as readonly string[]).includes(k)) say("system.key", `${at}.${k}`, "unknown key");
    if (typeof c.id !== "string" || !CONNECTION_ID.test(c.id)) say("system.connection", `${at}.id`, "provider/<provider id>, chart/<chart id>[@<space>] or sites/<space>");
    else if (ids.has(c.id)) say("system.connection", `${at}.id`, `${c.id} is listed twice`);
    else ids.add(c.id);
    const okKind = (CONNECTION_KINDS as readonly unknown[]).includes(c.kind);
    if (!okKind) say("system.status", `${at}.kind`, CONNECTION_KINDS.join(", "));
    const id = typeof c.id === "string" ? c.id : "";
    // What the id names: a provider of the table (its section fixed by its need kind), a chart, or a space's sites.
    if (id.startsWith("provider/")) {
      const p = provider(id.slice(9));
      if (c.provider !== id.slice(9)) say("system.connection", `${at}.provider`, `the provider its id names (${id.slice(9)})`);
      if (c.chart !== undefined) say("system.connection", `${at}.chart`, "a provider's connection names no chart");
      if (!p) say("system.connection", `${at}.provider`, `${id.slice(9)} is not a provider of the table`);
      else if (okKind && providerConnection(p.id) !== c.kind) say("system.connection", `${at}.kind`, `${p.id} is a provider of ${p.kind}: a ${providerConnection(p.id)}`);
    } else if (id.startsWith("chart/")) {
      const [chart, space] = id.slice(6).split("@");
      if (c.chart !== chart || !CHART_ID.test(chart)) say("system.connection", `${at}.chart`, `the chart its id names (${chart})`);
      if (c.provider !== undefined) say("system.connection", `${at}.provider`, "a connector chart's connection names no provider");
      if (space !== undefined && c.space !== space) say("system.connection", `${at}.space`, `the space its id names (${space})`);
      if (space === undefined && c.space !== undefined) say("system.connection", `${at}.space`, "a connector of the machine scope, or not installed, names no space");
    } else if (id.startsWith("sites/")) {
      if (c.kind !== "source") say("system.connection", `${at}.kind`, "a space's sites are a source");
      if (c.space !== id.slice(6)) say("system.connection", `${at}.space`, `the space its id names (${id.slice(6)})`);
      if (c.provider !== undefined || c.chart !== undefined) say("system.connection", at, "a space's sites name no provider and no chart");
    }
    if (!isText(c.title)) say("system.connection", `${at}.title`, "words in English and French ({ en, fr })");
    const d = c.directions;
    if (!isObj(d) || !Array.isArray(d.can) || !Array.isArray(d.uses)) say("system.connection", `${at}.directions`, "{ can: [...], uses: [...] }");
    else {
      for (const k of Object.keys(d)) if (k !== "can" && k !== "uses") say("system.key", `${at}.directions.${k}`, "unknown key");
      const allowed: readonly string[] = okKind ? KIND_DIRECTIONS[c.kind as ConnectionKind] : DIRECTIONS;
      for (const side of ["can", "uses"] as const) {
        const xs = d[side] as unknown[];
        xs.forEach((x, j) => { if (!allowed.includes(x as string)) say("system.connection", `${at}.directions.${side}[${j}]`, `${String(x)}: ${okKind ? `a ${String(c.kind)} is used to ${allowed.join(" or ") || "nothing"}` : DIRECTIONS.join(", ")}`); });
        if (new Set(xs).size !== xs.length) say("system.connection", `${at}.directions.${side}`, "a direction is listed twice");
      }
      (d.uses as unknown[]).forEach((x, j) => { if (!(d.can as unknown[]).includes(x)) say("system.connection", `${at}.directions.uses[${j}]`, `${String(x)} is not something it can be used for`); });
      if (c.status !== "connected" && (d.uses as unknown[]).length) say("system.connection", `${at}.directions.uses`, "only a connected connection is used for something");
      if (id.startsWith("provider/") && provider(id.slice(9))) {
        if ((d.can as unknown[]).length) say("system.connection", `${at}.directions.can`, `${id.slice(9)} has no direction: []`);
      }
    }
    if (!(CONNECTION_STATUSES as readonly unknown[]).includes(c.status)) say("system.status", `${at}.status`, CONNECTION_STATUSES.join(", "));
    if (c.status === "soon" && !id.startsWith("chart/")) say("system.connection", `${at}.status`, "only a connector chart is announced");
    const connected = c.status === "connected";
    if (c.waits !== undefined) {
      if (!(CONNECTION_WAITS as readonly unknown[]).includes(c.waits)) say("system.status", `${at}.waits`, CONNECTION_WAITS.join(", "));
      if (c.kind !== "channel" || c.status === "soon" || c.health === "healthy") say("system.connection", `${at}.waits`, "only a channel not in use yet waits for a person");
    }
    if (c.health !== undefined) {
      if (!ctx.healths.includes(c.health as string)) say("system.status", `${at}.health`, ctx.healths.join(", "));
      if (!connected) say("system.connection", `${at}.health`, "only a connected connection has a health");
    }
    if (c.reason !== undefined) {
      if (!ctx.reasons.includes(c.reason as string)) say("system.status", `${at}.reason`, `${String(c.reason)} is not a known reason`);
      if (c.health === undefined || c.health === "healthy") say("system.connection", `${at}.reason`, "a reason goes with a health that is not healthy");
    }
    if (connected) {
      if (typeof c.from !== "string" || !((CONNECTION_FROM as readonly string[]).includes(c.from) || CHART_ID.test(c.from))) say("system.connection", `${at}.from`, "a connected connection says who set it up: owner, setup or a chart id");
    } else if (c.from !== undefined) say("system.connection", `${at}.from`, "only a connected connection says who set it up");
    if (!Array.isArray(c.usedBy)) say("system.connection", `${at}.usedBy`, "a list of instances, possibly empty");
    else {
      c.usedBy.forEach((x, j) => {
        if (typeof x !== "string" || !INSTANCE_REF.test(x)) say("system.connection", `${at}.usedBy[${j}]`, "<space or machine>/<chart>[@<project>]");
        else if (!ctx.instances.has(x)) say("system.connection", `${at}.usedBy[${j}]`, `${x} is not a release of the document`);
      });
      if (new Set(c.usedBy).size !== c.usedBy.length) say("system.connection", `${at}.usedBy`, "an instance is listed twice");
      if (!connected && c.usedBy.length) say("system.connection", `${at}.usedBy`, "only a connected connection is used");
    }
    // Its sign-ins (RFC 0038 §3): a connected connection's, or an account's or a part of the machine's, connected or not (§5).
    if (c.signins !== undefined) {
      if (!connected && c.kind !== "account" && c.kind !== "machine") say("system.connection", `${at}.signins`, "only a connected connection, an account or a part of the machine lists its sign-ins");
      for (const p of signinsProblems(c.signins, `${at}.signins`)) say("system.connection", p.field, p.msg);
    }
    // Its accounts (RFC 0039 §1): a connected account's logins, in their order; an empty list for an account the runtime
    // keeps the logins of, with none yet.
    if (c.accounts !== undefined) {
      if (c.kind !== "account" || !id.startsWith("provider/")) say("system.connection", `${at}.accounts`, "only an account of a provider lists its accounts");
      else if (!connected && Array.isArray(c.accounts) && c.accounts.length) say("system.connection", `${at}.accounts`, "an account not connected lists no login");
      for (const p of accountsProblems(c.accounts, at)) say(p.rule === "system.account" ? "system.connection" : p.rule, p.field, p.msg);
    }
    if (c.space !== undefined && (!isSpaceId(c.space) || !ctx.spaces.has(c.space))) say("system.connection", `${at}.space`, `${String(c.space)} is not a space of the document`);
    if (c.detail !== undefined) {
      if (!isText(c.detail) || [c.detail.en, c.detail.fr].some(s => s.length > DETAIL_MAX || /[\r\n]/.test(s))) say("system.connection", `${at}.detail`, `one sentence in English and French, ${DETAIL_MAX} characters at most`);
      else if ([c.detail.en, c.detail.fr].some(s => LEAKY.test(s))) say("system.connection", `${at}.detail`, "never an address, an e-mail, a link or a token");
    }
  });
  return out;
}

/** The problems of the document's `setup` (rule `system.setup`). */
export function setupProblems(s: unknown): ConnProblem[] {
  const out: ConnProblem[] = [];
  const say = (field: string, msg: string) => out.push({ rule: "system.setup", field, msg });
  if (!isObj(s)) { say("setup", "{ done, at?, steps, left }"); return out; }
  for (const k of Object.keys(s)) if (!(SETUP_KEYS as readonly string[]).includes(k)) out.push({ rule: "system.key", field: `setup.${k}`, msg: "unknown key" });
  if (typeof s.done !== "boolean") say("setup.done", "true or false");
  for (const k of ["steps", "left"] as const) if (!Number.isInteger(s[k]) || (s[k] as number) < 0) say(`setup.${k}`, "a whole number, 0 or more");
  if (Number.isInteger(s.steps) && Number.isInteger(s.left) && (s.left as number) > (s.steps as number)) say("setup.left", "counted among steps");
  if (s.done === true && !isDate(s.at)) say("setup.at", "when the setup was first done, an ISO date");
  if (s.behind !== undefined && s.behind !== true) say("setup.behind", "true, or left out");
  if (s.done === false && s.at !== undefined) say("setup.at", "left out while the setup is not done");
  return out;
}
