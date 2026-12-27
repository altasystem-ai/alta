// Repair runtime.settings of OpenClaw (docs/standards/alta-chart-extensions-0.2.md §13, alta-runtime-0.1 §3.9, RFC 0074): its
// settings file cannot be read any more (cut by a full disk or a power loss, a comma lost in an edit by hand), so its
// Gateway does not start, and OpenClaw's own Doctor leaves a file it cannot parse to a person.
//
//   openclaw config validate --json                       is the file read? While it is, nothing is done
//   the same, with OPENCLAW_CONFIG_PATH on each copy      the first one OpenClaw accepts, with its `gateway.mode`:
//                                                         openclaw.json.last-good (kept by its Gateway at each good
//                                                         start), openclaw.json.bak, then Alta's own daily copy
//                                                         (../lib/restore-point.mjs)
//   openclaw gateway restart                              then its RPC probe, until it answers
//
// The broken file is moved to ~/.local/state/alta/runtime/openclaw/aside/<time>/, never deleted. The settings are never
// read here, shown or logged: OpenClaw says whether they hold.

import { chmodSync, copyFileSync, existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { RUNTIME_PROFILE } from "../../../server/lib/paths.mjs";
import { runtimeHome } from "../../lib/home.mjs";
import { manifest } from "../lib/manifest.mjs";
import { answers, asideDir, copies } from "../lib/restore-point.mjs";
import { oc, ocJson, say, why } from "../lib/oc.mjs";

const MIN = 60 * 1000;
/** How long the Gateway may take to answer once started, and between two looks (the tests shorten them). */
export const WAIT = { startMs: 5 * MIN, everyMs: 5000 };

const env = file => ({ OPENCLAW_CONFIG_PATH: file });
/** Does OpenClaw read this settings file: true, false, or null when it does not say. */
async function valid(file) {
  const { json } = await ocJson(["config", "validate", "--json"], { timeout: MIN, env: env(file) });
  return typeof json?.valid === "boolean" ? json.valid : null;
}
/** Settings a Gateway starts with: read, and not an empty shell. */
const starts = async file => (await valid(file)) === true && !!(await oc(["config", "get", "gateway.mode"], { timeout: MIN, env: env(file) })).out.trim();

/** { file, from } the settings to put back, or { why }. */
async function look() {
  const { home } = runtimeHome(manifest, RUNTIME_PROFILE);
  const file = join(home, "openclaw.json");
  const kept = [`${file}.last-good`, `${file}.bak`, ...copies(RUNTIME_PROFILE)].filter(f => existsSync(f));
  if (!existsSync(file) && !kept.length) return { why: "OpenClaw has no settings here" };
  const now = existsSync(file) ? await valid(file) : false;
  if (now === null) return { why: "OpenClaw does not say whether it reads its settings" };
  if (now) return { why: "OpenClaw reads its settings: they are not the cause" };
  for (const from of kept) if (await starts(from)) return { file, from };
  return { why: "no earlier settings that OpenClaw reads are kept" };
}

async function up() {
  for (const end = Date.now() + WAIT.startMs; ;) {
    if (await answers()) return true;
    if (Date.now() >= end) return false;
    await new Promise(r => setTimeout(r, WAIT.everyMs));
  }
}

export default {
  id: "runtime.settings",
  validate: a => Object.keys(a ?? {}).map(k => `unknown argument ${k}`),
  probe: async () => { const l = await look(); return l.why ? { why: l.why } : { found: true }; },
  plan(_a, probe) {
    return {
      summary: "Put back the last settings of OpenClaw that worked",
      title: say("Put back the settings that worked", "Remettre les réglages qui marchaient"),
      body: say(
        "OpenClaw can no longer read its settings file, so it does not start. The last settings it started with take its place, and it starts again. The broken file is kept aside; a setting changed since that copy is to be made again.",
        "OpenClaw n'arrive plus à lire son fichier de réglages, donc il ne démarre pas. Les derniers réglages avec lesquels il a démarré prennent sa place, et il redémarre. Le fichier abîmé est gardé à part ; un réglage changé depuis cette copie est à refaire."),
      command: "openclaw config validate\nopenclaw gateway restart",
      writes: [say("OpenClaw's settings file", "le fichier de réglages d'OpenClaw")],
      ...(probe?.found ? {} : { blocked: say(`Not possible: ${probe?.why ?? "nothing is known"}.`, "Rien à remettre : les réglages sont lus, ou aucune copie qui marchait n'est connue.") }),
    };
  },
  /**
   * @param {any} _a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(_a, { signal, log } = {}) {
    const l = await look();
    if (l.why) return { ok: false, error: l.why };
    const next = `${l.file}.alta-next`, aside = asideDir(RUNTIME_PROFILE);
    try {
      copyFileSync(l.from, next); chmodSync(next, 0o600);
      if (existsSync(l.file)) {
        mkdirSync(aside, { recursive: true, mode: 0o700 });
        copyFileSync(l.file, join(aside, "openclaw.json")); chmodSync(join(aside, "openclaw.json"), 0o600);
      }
      renameSync(next, l.file);   // in one move: the file is the broken one or the good one, never none
    } catch (e) { rmSync(next, { force: true }); return { ok: false, error: `the settings could not be written, nothing changed: ${e.code ?? "error"}` }; }
    log?.("the last settings that worked are in place, the broken file is kept aside");
    const r = await oc(["gateway", "restart"], { signal, timeout: 2 * MIN });
    if (!(await up())) return { ok: false, error: `the settings are back, but OpenClaw's Gateway does not answer${r.ok ? "" : `: ${why(r, `exit ${r.code}`)}`}` };
    return { ok: true, changed: true, aside };
  },
  verify: async () => ({ ok: await answers() }),
};
