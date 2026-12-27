// alta.app/0.1: the manifest of an app for Alta OS (docs/standards/alta-app-0.1.md, rfcs/0017). An app is a folder
// with this manifest (alta-app.json) and a static page (its `view`), built into the Alta OS app, listed by the server
// (GET /api/apps), served under /apps/<app id>/ and shown in a frame of Alta OS's page. The manifest is data: nothing in
// it is run, and it adds nothing to a closed list.
//
// Every message ends with its rule id in brackets (`(app.view)`), as the flows' do: the SDK reads it from there.

export const APP_SCHEMA = "alta.app/0.1";
/** The app id: dotted, like a chart extension's (alta-chart-extensions-0.2 §3a). */
export const APP_ID = /^[a-z][a-z0-9]{0,31}(\.[a-z][a-z0-9-]{0,31}){1,3}$/;
export const NAV_ID = /^[a-z][a-z0-9-]{0,31}$/;
export const MAX_NAV = 8;
export const ICON_MAX_BYTES = 16 * 1024;
export const REGISTERS = ["impersonal", "familiar"] as const;
export type AppRegister = (typeof REGISTERS)[number];

export interface AppText { en: string; fr: string }
export interface AppNav { id: string; label: AppText; path: string }
export interface AppManifest {
  schema: typeof APP_SCHEMA;
  id: string;
  name: AppText;
  summary: AppText;
  version: string;
  requires?: { alta: string };
  view: string;
  icon?: string;
  nav: AppNav[];
  register?: AppRegister;
  docs?: string;
}

/** What the folder holds, when the caller read it: each file's size by its path relative to the folder ("view/index.html"). */
export interface AppEnv { files?: Readonly<Record<string, number>> }

const KEYS = new Set(["schema", "id", "name", "summary", "version", "requires", "view", "icon", "nav", "register", "docs"]);
const NAV_KEYS = new Set(["id", "label", "path"]);
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z.-]+)?$/;
// A range of versions: one or more comparators (>=0.1, <1, ^0.1.0, ~0.1, 0.1.x), space-separated, or *.
const RANGE = /^(\*|(([<>]=?|[~^=])?\d+(\.(\d+|x|\*)){0,2}(-[0-9A-Za-z.-]+)?)(\s+([<>]=?|[~^=])?\d+(\.(\d+|x|\*)){0,2}(-[0-9A-Za-z.-]+)?)*)$/;

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
/** A path inside the folder: relative, forward slashes, no `.` or `..` segment, no empty one. */
export const insidePath = (p: unknown): p is string =>
  typeof p === "string" && p.length > 0 && p.length <= 200 && !p.startsWith("/") && !p.includes("\\") &&
  p.split("/").every(s => s !== "" && s !== "." && s !== ".." && /^[A-Za-z0-9._-]+$/.test(s));

function text(at: string, t: unknown, max: number): string[] {
  if (!isObj(t)) return [`${at} must be { en, fr } (app.text)`];
  const out: string[] = [];
  for (const k of Object.keys(t)) if (k !== "en" && k !== "fr") out.push(`${at}.${k}: only en and fr (app.text)`);
  for (const l of ["en", "fr"] as const) {
    const v = t[l];
    if (typeof v !== "string" || !v.trim()) out.push(`${at}.${l} must be a text (app.text)`);
    else if (v.length > max) out.push(`${at}.${l}: at most ${max} characters (app.text)`);
  }
  return out;
}

/** The problems of an app manifest (empty: valid). With `env.files`, the files it names are checked too. */
export function checkApp(doc: unknown, env: AppEnv = {}): string[] {
  if (!isObj(doc)) return ["the manifest must be an object (app.schema)"];
  const a = doc;
  const p: string[] = [];
  if (a.schema !== APP_SCHEMA) p.push(`schema must be ${APP_SCHEMA} (app.schema)`);
  for (const k of Object.keys(a)) if (!KEYS.has(k)) p.push(`${k}: unknown key (app.unknown-key)`);
  if (typeof a.id !== "string" || !APP_ID.test(a.id)) p.push("id must be a dotted lower-case id, such as alta.world (app.id)");
  p.push(...text("name", a.name, 40), ...text("summary", a.summary, 200));
  if (typeof a.version !== "string" || !SEMVER.test(a.version)) p.push("version must be a semver MAJOR.MINOR.PATCH (app.version)");
  if (a.requires !== undefined) {
    if (!isObj(a.requires)) p.push("requires must be { alta } (app.version)");
    else {
      for (const k of Object.keys(a.requires)) if (k !== "alta") p.push(`requires.${k}: unknown key (app.unknown-key)`);
      if (typeof a.requires.alta !== "string" || !RANGE.test(a.requires.alta.trim())) p.push("requires.alta must be a semver range, such as >=0.1 (app.version)");
    }
  }
  if (!insidePath(a.view) || !a.view.endsWith(".html")) p.push("view must be a path inside the folder to an .html file, such as view/index.html (app.view)");
  else if (env.files && !(a.view in env.files)) p.push(`view: ${a.view} is not in the folder (app.view)`);
  if (a.icon !== undefined) {
    if (!insidePath(a.icon) || !a.icon.endsWith(".svg")) p.push("icon must be a path inside the folder to an .svg file (app.icon)");
    else if (env.files && !(a.icon in env.files)) p.push(`icon: ${a.icon} is not in the folder (app.icon)`);
    else if (env.files && env.files[a.icon] > ICON_MAX_BYTES) p.push(`icon: ${a.icon} is over ${ICON_MAX_BYTES / 1024} KB (app.icon)`);
  }
  if (!Array.isArray(a.nav) || a.nav.length < 1 || a.nav.length > MAX_NAV) p.push(`nav must list 1 to ${MAX_NAV} entries (app.nav)`);
  else {
    const seen = new Set<string>();
    a.nav.forEach((n, i) => {
      const at = `nav[${i}]`;
      if (!isObj(n)) { p.push(`${at} must be an object (app.nav)`); return; }
      for (const k of Object.keys(n)) if (!NAV_KEYS.has(k)) p.push(`${at}.${k}: unknown key (app.unknown-key)`);
      if (typeof n.id !== "string" || !NAV_ID.test(n.id)) p.push(`${at}.id must be a short lower-case id (app.nav)`);
      else if (seen.has(n.id)) p.push(`${at}.id: ${n.id} is listed twice (app.nav)`);
      else seen.add(n.id);
      p.push(...text(`${at}.label`, n.label, 32));
      if (typeof n.path !== "string" || !/^#[^\s]{0,200}$/.test(n.path)) p.push(`${at}.path must be a hash, such as # or #tasks (app.nav)`);
    });
  }
  if (a.register !== undefined && !(REGISTERS as readonly unknown[]).includes(a.register)) p.push(`register must be one of ${REGISTERS.join(", ")} (app.register)`);
  if (a.docs !== undefined && (typeof a.docs !== "string" || !/^https:\/\/[^\s]+$/.test(a.docs))) p.push("docs must be an https address (app.docs)");
  return p;
}

/** The problems of the apps of one build or one server, together: each one's, and an id held twice. */
export function checkApps(apps: readonly { id?: unknown; where: string }[]): string[] {
  const seen = new Map<string, string>();
  const p: string[] = [];
  for (const a of apps) {
    if (typeof a.id !== "string") continue;
    const before = seen.get(a.id);
    if (before) p.push(`${a.where}: the id ${a.id} is already the one of ${before} (app.duplicate)`);
    else seen.set(a.id, a.where);
  }
  return p;
}
