// Extensions (alta-chart §3a, RFC 0006): the data a chart carries for an app, under that app's id. The protocol checks
// only the envelope (the id, a JSON object, its size, the folder of its files) and never reads what is inside: an app
// says what its extension holds on its own page and checks it with a validator it registers here, in code. An
// extension is data: nothing in it is run, and it never widens what the chart does on the machine (no executor, need,
// part, sign-in or online service is read from it; the risk and the locality are computed without it). A reader that
// does not know an extension leaves it out and says so; an install never fails because of one.

import type { ChartFile } from "./chart";

/** An app id: dotted lower-case words, two at least ("alta.world", "alta.company", "acme.notes"). */
export const EXTENSION_ID = /^[a-z][a-z0-9]{0,31}(\.[a-z][a-z0-9-]{0,31}){1,3}$/;
/** At most this many extensions in one chart. */
export const MAX_EXTENSIONS = 8;
/** The JSON of one extension, in bytes (chart.json itself stays at most 256 KB). */
export const EXTENSION_MAX_BYTES = 128 * 1024;
/** The folder a chart keeps an extension's files in: `extensions/<app id>/`. */
export const extensionFolder = (id: string) => `extensions/${id}/`;

/** A problem an extension's validator finds, as a chart's own (alta-chart §18): its field starts with `extensions["<id>"]`. */
export interface ExtensionProblem { rule: string; field: string; msg: string; level?: "warning" }

/** What a validator is given: the chart, its files (when the caller read the folder), and its app's own environment. */
export interface ExtensionContext {
  /** The whole chart, as given (not validated by the extension: the protocol checks it). */
  chart: Record<string, unknown>;
  /** The field the extension is at: `extensions["<id>"]`. Every problem's field starts with it. */
  field: string;
  /** The files of the chart folder, when the caller gave them (ChartEnv.files). */
  files?: Record<string, ChartFile>;
  /** What the caller gave this app (ChartEnv.apps[<id>]): opaque to the protocol. */
  app?: unknown;
}

/** An app's extension: its id, the page that specifies it, and its validator. Registered in code, never by a file. */
export interface ExtensionValidator {
  id: string;
  /** The page of docs/standards that says what the extension holds. */
  standard?: string;
  /** The problems of the extension's value (an object, already checked by the envelope). */
  problems(value: Record<string, unknown>, ctx: ExtensionContext): ExtensionProblem[];
}

const REGISTRY = new Map<string, ExtensionValidator>();

/** Registers an app's validator (the composition points do: the server, the CLI, the SDK). A second one with the same id replaces it. */
export function registerExtension(v: ExtensionValidator): void {
  if (!EXTENSION_ID.test(v.id)) throw new Error(`${v.id} is not an app id (${EXTENSION_ID})`);
  REGISTRY.set(v.id, v);
}
/** Removes a registered validator (tests). */
export function unregisterExtension(id: string): void { REGISTRY.delete(id); }
/** The validators registered here, by id. */
export const registeredExtensions = (): readonly ExtensionValidator[] => [...REGISTRY.values()];

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
/** The field of an extension: `extensions["alta.world"]`. */
export const extensionField = (id: string) => `extensions["${id}"]`;

/** The extensions a chart carries, as given (an empty object when it has none or the field is not an object). */
export const extensionsOf = (c: unknown): Record<string, unknown> =>
  isObj(c) && isObj(c.extensions) ? Object.fromEntries(Object.entries(c.extensions).filter(([k]) => k !== "$comment")) : {};

/** The ids of the extensions a chart carries that no validator here knows: a reader leaves them out and says so. */
export function unknownExtensions(c: unknown, known: readonly ExtensionValidator[] = registeredExtensions()): string[] {
  return Object.keys(extensionsOf(c)).filter(id => !known.some(v => v.id === id));
}

/**
 * The problems of a chart's `extensions` (rules `chart.extension`, `chart.extension-unknown`): the envelope, the files
 * under `extensions/`, then each known extension by its app's validator. `known`: the validators to use (default: the
 * registered ones); `apps`: what the caller gives each app.
 */
export function extensionProblems(c: Record<string, unknown>, o: { known?: readonly ExtensionValidator[]; files?: Record<string, ChartFile>; apps?: Record<string, unknown> } = {}): ExtensionProblem[] {
  const out: ExtensionProblem[] = [];
  const say = (field: string, msg: string) => out.push({ rule: "chart.extension", field, msg });
  const known = o.known ?? registeredExtensions();
  const raw = c.extensions;
  if (raw !== undefined && !isObj(raw)) say("extensions", "an object of extensions by app id: { \"<app id>\": { … } }");
  const exts = extensionsOf(c);
  const ids = Object.keys(exts);
  if (raw !== undefined && isObj(raw) && !ids.length) say("extensions", "an empty extensions object: leave it out");
  if (ids.length > MAX_EXTENSIONS) say("extensions", `${ids.length} extensions: ${MAX_EXTENSIONS} at most`);
  for (const id of ids) {
    const field = extensionField(id);
    if (!EXTENSION_ID.test(id)) { say(field, `${id} is not an app id: dotted lower-case words, such as alta.world`); continue; }
    const v = exts[id];
    if (!isObj(v)) { say(field, "an extension is a JSON object"); continue; }
    const bytes = new TextEncoder().encode(JSON.stringify(v)).length;
    if (bytes > EXTENSION_MAX_BYTES) { say(field, `${Math.ceil(bytes / 1024)} KB: an extension holds ${EXTENSION_MAX_BYTES / 1024} KB at most`); continue; }
    const app = known.find(x => x.id === id);
    if (!app) { out.push({ rule: "chart.extension-unknown", field, msg: `no app here reads ${id}: it is left out, and the chart installs without it`, level: "warning" }); continue; }
    out.push(...app.problems(v, { chart: c, field, files: o.files, app: o.apps?.[id] }));
  }
  // The files of an extension live in the folder named after it, and only for an extension the chart carries.
  for (const p of Object.keys(o.files ?? {})) {
    if (!p.startsWith("extensions/")) continue;
    const id = p.split("/")[1] ?? "";
    if (!ids.includes(id) || p === `extensions/${id}`) say("extensions", `${p}: the files of an extension are in extensions/<app id>/, for an extension the chart carries`);
  }
  return out;
}
