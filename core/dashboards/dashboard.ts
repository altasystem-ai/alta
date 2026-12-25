// Dashboards made by agents (alta.dashboard/0.1, docs/standards/alta-dashboard-0.1.md, RFC 0043). A dashboard is two
// files side by side in a folder `dashboards/` of an agent's working folder or of a project's folder: `<id>.html`, one
// self-contained page, and `<id>.json`, its manifest. The server lists them and serves each page to the owner's window
// under a policy that gives the page nothing of the machine (DASHBOARD_CSP): its own inline style and script, images
// from data: addresses, no network, no form, in an origin of its own. This module is the format, pure: the manifest
// and its validator, the ids, the limits, the policy. The protocol names no app.

export const DASHBOARD_SCHEMA = "alta.dashboard/0.1";
/** The folder of an agent's working folder, or of a project's folder, that holds dashboards. */
export const DASHBOARDS_DIR = "dashboards";
/** The name of a dashboard in its folder: its two files are `<name>.html` and `<name>.json`. */
export const DASHBOARD_NAME = /^[a-z][a-z0-9-]{0,39}$/;
/** The most bytes of a dashboard's page, and of its manifest. */
export const MAX_DASHBOARD_BYTES = 512 * 1024;
export const MAX_MANIFEST_BYTES = 8 * 1024;
/** The most dashboards one folder lists. */
export const MAX_DASHBOARDS = 48;
export const DASHBOARD_TITLE_MAX = 80;

/** A text of an interface: one string, or English and French. */
export type Text = string | { en: string; fr: string };

/** The manifest of a dashboard (`<name>.json`). */
export interface DashboardManifest {
  schema: typeof DASHBOARD_SCHEMA;
  /** One line, 1 to 80 characters; in one language or in English and French. */
  title: Text;
  /**
   * In a project's folder: the agent of the space that made it, `<chart>/<agent>`. In a chart instance's folder: the
   * agent of that chart it belongs to. In an agent's own folder it is that agent, whatever is written.
   */
  agent?: string;
  /** When its data was last written (ISO 8601). Left out: the page's file time. */
  updatedAt?: string;
}
export const DASHBOARD_KEYS = ["schema", "title", "agent", "updatedAt"] as const;
const AGENT = /^[a-z0-9][a-z0-9-]{0,63}\/[a-z][a-z0-9-]{0,63}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const oneLine = (x: unknown): x is string => typeof x === "string" && !!x.trim() && [...x].length <= DASHBOARD_TITLE_MAX && !/[\u0000-\u001f\u007f]/.test(x);

/** The problems of a dashboard's manifest (empty: it is one). Rule ids `dashboard.schema`, `dashboard.field`. */
export function checkDashboard(input: unknown): string[] {
  if (!isObj(input)) return ["dashboard: a dashboard's manifest is a JSON object (dashboard.schema)"];
  if (input.schema !== DASHBOARD_SCHEMA) return [`schema: schema must be ${DASHBOARD_SCHEMA} (dashboard.schema)`];
  const p: string[] = [];
  const say = (field: string, msg: string) => p.push(`${field}: ${msg} (dashboard.field)`);
  for (const k of Object.keys(input)) if (!(DASHBOARD_KEYS as readonly string[]).includes(k)) say(k, `unknown key ${k}; a dashboard's manifest has ${DASHBOARD_KEYS.join(", ")}`);
  const t = input.title;
  if (!(oneLine(t) || (isObj(t) && oneLine(t.en) && oneLine(t.fr) && Object.keys(t).length === 2))) say("title", `one line of 1 to ${DASHBOARD_TITLE_MAX} characters, or { en, fr }`);
  if (input.agent !== undefined && (typeof input.agent !== "string" || !AGENT.test(input.agent))) say("agent", "an agent of the space: <chart>/<agent>");
  if (input.updatedAt !== undefined && (typeof input.updatedAt !== "string" || !ISO.test(input.updatedAt) || Number.isNaN(Date.parse(input.updatedAt)))) say("updatedAt", "an ISO date");
  return p;
}

// ---------------------------------------------------------------- the id of a dashboard in a route

const SEG = "[a-z0-9][a-z0-9-]{0,63}";
const ID = new RegExp(`^(?:a~(${SEG})~(${SEG})|p~(${SEG})|c~(${SEG}))~([a-z][a-z0-9-]{0,39})$`);
/**
 * Where a dashboard is: the working folder of an agent of the space, the folder of one of its projects, or the own
 * folder of one of its chart instances (`instance`: the chart's id), where the scripts of the chart's flows write.
 */
export type DashboardPlace = { chart: string; agent: string; name: string } | { project: string; name: string } | { instance: string; name: string };
/** The id a route names a dashboard by, in its space: `a~<chart>~<agent>~<name>`, `p~<project>~<name>` or `c~<chart>~<name>`. */
export const dashboardId = (at: DashboardPlace): string =>
  ("project" in at ? `p~${at.project}~${at.name}` : "instance" in at ? `c~${at.instance}~${at.name}` : `a~${at.chart}~${at.agent}~${at.name}`);
/** The place an id names, or null: nothing but lower-case letters, digits, `-` and `~` passes. */
export function placeOf(id: unknown): DashboardPlace | null {
  const m = typeof id === "string" ? ID.exec(id) : null;
  if (!m) return null;
  return m[3] !== undefined ? { project: m[3], name: m[5] } : m[4] !== undefined ? { instance: m[4], name: m[5] } : { chart: m[1], agent: m[2], name: m[5] };
}

// ---------------------------------------------------------------- how a page is served

/**
 * The policy a dashboard's page is served under. `sandbox allow-scripts`: the page runs in an origin of its own, so
 * it reads nothing of the server's (no storage, no cookie, no token) and can send no form nor move the window that
 * shows it. `default-src 'none'`: no request leaves the page, to the server or anywhere. Only its own inline style and
 * script run, and images come from data: addresses.
 */
export const DASHBOARD_CSP = "sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'self'";
/** The `sandbox` of the frame that shows a dashboard: scripts, and nothing else (no same origin, no form, no top navigation, no popup). */
export const DASHBOARD_SANDBOX = "allow-scripts";

/** One dashboard as `GET /api/dashboards` lists it. */
export interface DashboardRow {
  id: string;
  space: string;
  title: Text;
  /** The agent that made it, when it is one of the space. */
  agent?: { chart: string; agent: string; title: Text };
  /** The project whose folder holds it. */
  project?: { id: string; title: string };
  updatedAt: string;
  bytes: number;
  /** The address of its page for a frame: a path of the server that carries no right to anything else. */
  frame: string;
}
