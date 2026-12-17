// The connections of a machine as the settings show them (RFC 0031 §4): its channels, its sources and its accounts,
// each listed "connected" then "available" (those to come among them, tagged), with what it is used for, its state,
// who set it up and who uses it. Pure: no DOM, no I/O.
//
// It reads the system document's `connections` and `todo` (alta.system/1 §3b) and the catalog's titles (GET
// /api/charts): the rows, their order, their status, their health and their directions are the document's; nothing is
// computed here. A row's action is one that exists: the step of a todo about it (`todo[].connection`), or, for a row
// a connector chart backs, its page (connected) or the drawer that adds it (available); for a row the page says has a
// page of its own (`pages`), that page. Another provider of the table and what is announced have none.
import { CONNECTION_KINDS, type ConnectionKind, type Direction } from "../../../../core/charts/needs";
import { checkSystem, SYSTEM_FORMAT, type CatalogChart, type SystemDocument, type SystemSource, type Todo } from "./system";
import type { SystemConnection } from "../../../../core/system/connections";
import type { SigninState as ConnectionSigninState } from "../../../../core/system/signins";
import type { Text } from "../model";

export { CONNECTION_KINDS };
export type { ConnectionKind, ConnectionSigninState, Direction, SystemConnection };

/** The directions a page shows for each kind, in the order it shows them (an account or a part of the machine has none). */
export const SHOWN_DIRECTIONS: Readonly<Record<ConnectionKind, readonly Direction[]>> = { channel: ["talk", "read"], source: ["read", "send"], account: [], machine: [] };
/** The groups of a list, in order. */
export const CONNECTION_GROUPS = ["connected", "available"] as const;
export type ConnectionGroup = (typeof CONNECTION_GROUPS)[number];

/** A sign-in's own action (RFC 0038 §5): its executor and arguments, played alone with a plan card. */
export interface SigninPlay { do: "signin"; use: string; args: Record<string, unknown> }
/**
 * What a row's button does: the step of a todo (Setup over it), a connector chart's page, the drawer that adds it, an
 * account's sign-in played alone (Connect), or the connection's own page (`there`: it is in place, so "Manage"; else
 * "Connect").
 */
export type ConnectionAction =
  | { do: "step"; chart: string; step: string; space: string; label: Text }
  | { do: "open"; chart: string }
  | { do: "add"; chart: string }
  | { do: "page"; there: boolean }
  | SigninPlay;

export interface ConnectionUser { ref: string; chart: string; space: string; project?: string; title: Text; spaceTitle?: Text }

export interface ConnectionRowView {
  id: string;
  kind: ConnectionKind;
  group: ConnectionGroup;
  status: SystemConnection["status"];
  title: Text;
  detail?: Text;
  /** The directions its kind has that it can take: `used` when this machine uses it so. */
  directions: { dir: Direction; used: boolean }[];
  health?: SystemConnection["health"];
  reason?: string;
  /** Who set it up: the owner, the first setup, or a chart (its title from the catalog, else its id). */
  from?: { by: "owner" | "setup" } | { by: "chart"; chart: string; title: Text };
  /** The instances that use it, each with its chart's title (and its space's, outside the machine and the default space). */
  usedBy: ConnectionUser[];
  /** The todo about it, when the document has one. */
  todo?: Todo;
  action?: ConnectionAction;
  /** The sign-ins that keep it (RFC 0038 §3), in the document's order: each one's state and dates, and its step to sign in again. */
  signins?: ConnectionSigninView[];
}
/** A sign-in of a connection as a page shows it: the document's words and dates, its button the sign-in played again. */
export interface ConnectionSigninView {
  id: string; title: Text; state: ConnectionSigninState; at?: string; expires?: string;
  action?: SigninPlay;
  /**
   * A channel's sign-in that is done and has no session to renew (who may write to the agents): a rule of the one
   * connection, shown as its words alone, never as a second line "Connected".
   */
  rule?: true;
}
export interface ConnectionGroupView { group: ConnectionGroup; rows: ConnectionRowView[] }

/** The document and the catalog the connections are read from. */
export interface ConnectionsData { doc: SystemDocument | null; catalog: CatalogChart[] }

/** Reads a source: the document (refused when it is not a valid alta.system/1) and the catalog together. */
export async function loadConnections(source: SystemSource): Promise<ConnectionsData> {
  const [doc, catalog] = await Promise.all([source.system(), source.charts()]);
  if (doc) {
    const problems = checkSystem(doc);
    if (problems.length) throw Object.assign(new Error(`not ${SYSTEM_FORMAT}`), { code: "format", problems });
  }
  return { doc, catalog };
}

const SPACES_OF_MACHINE = new Set(["machine", "default"]);

/** An instance reference of `usedBy` (`<space>/<chart>[@<project>]`) with the titles a page shows. */
export function userOf(ref: string, doc: SystemDocument | null, titles: ReadonlyMap<string, Text>): ConnectionUser {
  const [space, rest = ""] = ref.split("/");
  const [chart, project] = rest.split("@");
  const s = doc?.spaces?.find(x => x.id === space);
  return {
    ref, chart, space, ...(project ? { project } : {}), title: titles.get(chart) ?? chart,
    ...(!SPACES_OF_MACHINE.has(space) && s ? { spaceTitle: s.title } : {}),
  };
}

/** The view of one connection row of the document. */
export function connectionRow(c: SystemConnection, doc: SystemDocument | null, catalog: readonly CatalogChart[] = [], pages: readonly string[] = []): ConnectionRowView {
  const titles = new Map<string, Text>(catalog.map(x => [x.id, x.title ?? x.id]));
  const todo = doc?.todo?.find(t => t.connection === c.id);
  // Chosen but not in place yet (its health `missing`: a channel whose sign-in was never done) is not listed as connected.
  const group: ConnectionGroup = c.status === "connected" && c.health !== "missing" ? "connected" : "available";
  const from: ConnectionRowView["from"] = c.from === undefined ? undefined
    : c.from === "owner" || c.from === "setup" ? { by: c.from }
    : { by: "chart" as const, chart: c.from, title: titles.get(c.from) ?? c.from };
  // An account not connected: its first sign-in, played alone from the list (Connect).
  const first = c.kind === "account" && c.status === "available" ? c.signins?.find(s => s.renew)?.renew : undefined;
  const action: ConnectionAction | undefined = first ? { do: "signin", use: first.use, args: first.args }
    : pages.includes(c.id) && c.status !== "soon" ? { do: "page", there: group === "connected" }
    : todo ? { do: "step", chart: todo.chart, step: todo.step, space: todo.space, label: todo.title }
    : c.chart && c.status === "connected" ? { do: "open", chart: c.chart }
    : c.chart && c.status === "available" ? { do: "add", chart: c.chart }
    : undefined;
  // A channel is one connection: its sign-ins that are done and have nothing to renew are its rules (their words
  // alone), and the one that only repeats the channel's name says nothing more than the row.
  const settled = (s: NonNullable<SystemConnection["signins"]>[number]) => c.kind === "channel" && s.state === "ok" && !s.renew && !s.expires;
  const signins: ConnectionSigninView[] = (c.status === "connected" ? c.signins ?? [] : [])
    .filter(s => !(settled(s) && JSON.stringify(s.title) === JSON.stringify(c.title)))
    .map(s => ({
      id: s.id, title: s.title, state: s.state, ...(s.at ? { at: s.at } : {}), ...(s.expires ? { expires: s.expires } : {}),
      ...(s.renew ? { action: { do: "signin" as const, use: s.renew.use, args: s.renew.args } } : {}),
      ...(settled(s) ? { rule: true as const } : {}),
    }));
  return {
    id: c.id, kind: c.kind, group, status: c.status, title: c.title, ...(c.detail ? { detail: c.detail } : {}),
    directions: SHOWN_DIRECTIONS[c.kind].filter(d => c.directions.can.includes(d)).map(d => ({ dir: d, used: c.directions.uses.includes(d) })),
    ...(c.health ? { health: c.health } : {}), ...(c.reason ? { reason: c.reason } : {}), ...(from ? { from } : {}),
    usedBy: c.usedBy.map(r => userOf(r, doc, titles)), ...(todo ? { todo } : {}), ...(action ? { action } : {}),
    ...(signins.length ? { signins } : {}),
  };
}

/** The rows of one kind, in the document's order, grouped connected then available (the empty group left out). `pages`: the ids of the connections that have a page of their own. */
export function connectionGroups(data: ConnectionsData, kind: ConnectionKind, pages: readonly string[] = []): ConnectionGroupView[] {
  const rows = (data.doc?.connections ?? []).filter(c => c.kind === kind).map(c => connectionRow(c, data.doc, data.catalog, pages));
  return CONNECTION_GROUPS.map(group => ({ group, rows: rows.filter(r => r.group === group) })).filter(g => g.rows.length);
}

/** One row by its id (a connection's own page), or undefined. */
export const connectionById = (data: ConnectionsData, id: string): ConnectionRowView | undefined => {
  const c = data.doc?.connections?.find(x => x.id === id);
  return c ? connectionRow(c, data.doc, data.catalog) : undefined;
};
