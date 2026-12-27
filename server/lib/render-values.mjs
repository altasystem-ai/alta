// The render values of a release (docs/standards/alta-chart-extensions-0.2.md §9, "Render marks"): what each `{{name}}` mark of an
// agent's text files becomes on this machine. They are read when a revision is recorded (install, upgrade, rollback)
// and kept in the release record as `render`, so every later render of that revision writes the same text.
//
//   renderValues(scope)       → { owner_slug, owner_display, language, timezone, home, space, space_title, …the engine marks this machine
//                               knows }, read from the owner profile, ~/.config/alta/system.toml and the environment
//   renderValuesOf(inputs)    → the same, from given inputs (pure: what the tests and renderValues use)
//
// The owner marks always get a value, with the engine's fallbacks (engine/lib/alta_hooks.py owner_display,
// engine/lib/alta_owner.py owner, alta-bootstrap os_language and os_timezone), so a machine whose setup wrote nothing
// yet still gets sensible words. An engine mark gets one only when the machine knows it; otherwise it is absent and the
// mark stays as written (`alta lint` warns about it in a community chart: chart.render-engine).
//
// Read only. Nothing here runs a program, and a value is never a secret.

import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { HOME } from "./paths.mjs";
import { machineKeys, sources } from "./charts.mjs";
import { DEFAULT_SPACE, listSpaces } from "../spaces/paths.mjs";

/** Language codes to the language's name, as the engine's setup proposes it (alta-bootstrap LANG_NAMES). */
export const LANG_NAMES = {
  en: "English", fr: "French", de: "German", es: "Spanish", it: "Italian", pt: "Portuguese", nl: "Dutch", th: "Thai",
  ja: "Japanese", zh: "Chinese", ko: "Korean", ru: "Russian", ar: "Arabic", sv: "Swedish", da: "Danish", no: "Norwegian",
  nb: "Norwegian", fi: "Finnish", pl: "Polish", tr: "Turkish", vi: "Vietnamese", id: "Indonesian", he: "Hebrew", hi: "Hindi",
};
const SLUG = /^[a-z0-9]+$/;
const TZ = /^(UTC|[A-Za-z_]+(\/[A-Za-z0-9_+-]+)+)$/;
const str = v => (typeof v === "string" && v.trim() !== "" ? v.trim() : undefined);

/** The language's name of a locale such as "fr_FR.UTF-8" or "en-US"; English when the code is not known. */
export function languageOf(locale) {
  const code = String(locale ?? "").split(/[_\-.@]/)[0].toLowerCase();
  return LANG_NAMES[code] ?? "English";
}

/**
 * The render values from given inputs:
 *   toml      the top-level keys of system.toml: read first, as the engine reads them
 *   profile   the owner profile (sources().owner: the answers file, the system chart's values), when system.toml is silent
 *   env       the environment (ALTA_OWNER, TZ, LC_ALL, LC_MESSAGES, LANG)
 *   home      the home folder
 *   tzFile    the text of ~/.config/alta/timezone, when there is one
 *   locale    the process's locale (Intl), zone the process's time zone (Intl)
 * @param {{ profile?: Record<string, any>, toml?: Record<string, any>, env?: Record<string, string | undefined>, home?: string, tzFile?: string, locale?: string, zone?: string }} [given]
 */
export function renderValuesOf({ profile = {}, toml = {}, env = {}, home = HOME, tzFile, locale, zone } = {}) {
  const slug = [env.ALTA_OWNER, toml.owner, profile.slug].map(str).find(v => v && SLUG.test(v)) ?? "owner";
  const display = str(toml.display_name) ?? str(profile.display_name) ?? slug;
  const language = str(toml.language) ?? str(profile.language) ?? languageOf(str(env.LC_ALL) ?? str(env.LC_MESSAGES) ?? str(env.LANG) ?? locale);
  const timezone = [toml.timezone, profile.timezone, env.TZ, tzFile, zone].map(str).find(v => v && TZ.test(v)) ?? "UTC";
  const out = { owner_slug: slug, owner_display: display, language, timezone, home };
  // The engine marks: only what this machine knows (an engine set up by alta-bootstrap writes these keys).
  const path = v => (v && v.startsWith("~/") ? join(home, v.slice(2)) : v);
  const engine = path(str(toml.engine));
  if (engine) {
    out.engine = engine;
    // alta_owner.agents_root: the agents folder beside engine/ (the Alta OS layout), else inside the engine checkout.
    out.agents = join(basename(engine) === "engine" && existsSync(join(dirname(engine), "agents")) ? dirname(engine) : engine, "agents");
  }
  const repo = path(str(toml.os_repo));
  if (repo) out.os_repo = repo;
  const ref = str(toml.engine_version);
  if (ref) out.template_ref = ref;
  const model = str(toml.default_model) ?? str(profile.default_model);
  if (model) out.model_primary = model;
  const group = toml.telegram === "skip" ? "none" : str(toml.telegram_group);
  if (group) out.telegram_group = group;
  if (toml.telegram === "skip") out.telegram_topic = "none";
  return out;
}

/**
 * The render values of this machine, now, for an instance in `scope` (a space id, or `machine`): what a new revision
 * keeps in its release record. `space` and `space_title` (alta-chart §9, "Render marks"): the space's id and its title
 * in the spaces file now; `machine` and "This machine" for the machine scope.
 */
export function renderValues(scope = "machine") {
  const space = typeof scope === "string" && scope ? scope : "machine";
  const title = space === "machine" ? "This machine" : (listSpaces(HOME).find(x => x.id === space)?.title || (space === DEFAULT_SPACE ? "This machine" : space));
  return { ...machineRenderValues(), space, space_title: title };
}

function machineRenderValues() {
  let tzFile, intl = {};
  try { tzFile = readFileSync(join(HOME, ".config/alta/timezone"), "utf8"); } catch { /* no such file: other sources decide */ }
  try { intl = Intl.DateTimeFormat().resolvedOptions(); } catch { /* no Intl data: other sources decide */ }
  const s = sources();
  return renderValuesOf({ profile: { ...s.owner, ...(str(s.answers?.default_model) ? { default_model: s.answers.default_model } : {}) }, toml: machineKeys(),
    env: process.env, home: HOME, tzFile, locale: intl.locale, zone: intl.timeZone });
}
