// Executors runtime.config-set and runtime.config-unset (OpenClaw): sets one setting of OpenClaw, from a closed list of paths, each with the values it takes
// (read in `openclaw config schema` of OpenClaw 2026.12.2). A path that names a credential is refused even if it were
// added to the list. Commands (seen in `openclaw config get|set|unset --help`):
//
//   probe   openclaw config get <path> --json                         the value before (an unset path exits 1)
//           openclaw config set <path> <json> --strict-json --dry-run validates the change, writes nothing
//   run     openclaw config set <path> <json> --strict-json
//           runtime.config-unset { path }: openclaw config unset <path>, OpenClaw's own default applies again (no dry
//           run in the plan); its proof is the run itself (a removal's step)
//   undo    openclaw config set <path> <value before> --strict-json, or openclaw config unset <path> when it was unset
//
// Proof: the `config { path, equals }` check.

import { oc, ocJson, say, shown, why } from "../lib/oc.mjs";

const BCP47 = /^[a-z]{2,3}(-[A-Z][a-z]{3})?(-([A-Z]{2}|[0-9]{3}))?$/;
/** path → { parse(text) → JSON value | undefined } */
export const PATHS = {
  "talk.provider": { parse: v => (/^[a-z0-9][a-z0-9._-]{0,63}$/.test(v) ? v : undefined), hint: "a provider id (system, mlx, …)" },
  "talk.speechLocale": { parse: v => (BCP47.test(v) ? v : undefined), hint: "a locale such as fr-FR" },
  "update.channel": { parse: v => (["stable", "extended-stable", "beta", "dev"].includes(v) ? v : undefined), hint: "stable, extended-stable, beta or dev" },
  "update.checkOnStart": { parse: v => (v === "true" ? true : v === "false" ? false : undefined), hint: "true or false" },
  // Which sessions an agent may list and read (sessions_list, sessions_history, sessions_search): OpenClaw has no
  // per-agent switch for it ("Gateway-wide and cannot be set per agent", docs/tools/multi-agent-sandbox-tools.md of
  // OpenClaw), only this one, `all` by default. Once a second space holds agents, `agent` keeps each agent to its own
  // sessions (RFC 0020 §6; the manifest's `separation`). `why`: what the card says it changes, by the value set.
  "tools.sessions.visibility": { parse: v => (["self", "tree", "agent", "all"].includes(v) ? v : undefined), hint: "self, tree, agent or all", global: true,
    why: v => v === "all" || v === undefined   // unset: OpenClaw's default, all
      ? say(" Every agent of OpenClaw may then list, read and search the conversations of every other agent again.",
        " Chaque agent d'OpenClaw peut alors de nouveau lister, lire et chercher dans les conversations de tous les autres agents.")
      : say(" Every agent of OpenClaw, those of the other spaces and the owner's own agents outside any space (the main agent included), then lists, reads and searches only its own conversations: none of them lists or reads another agent's conversations any more. Sending a message to an agent it is allowed to send to still works.",
        " Chaque agent d'OpenClaw, ceux des autres espaces et les agents du propriétaire hors de tout espace (l'agent principal compris), ne liste, ne lit et ne cherche alors que dans ses propres conversations : aucun ne liste ni ne lit plus les conversations d'un autre agent. Envoyer un message à un agent auquel il a le droit d'écrire fonctionne toujours.") },
};
const CREDENTIAL = /token|secret|key|password|auth/i;

const valueOf = a => PATHS[a.path].parse(String(a.value));
const unsetArgs = path => ["config", "unset", path];
/** The words a path's card adds for the value it gets (undefined: unset). */
const whyOf = (path, v) => { const w = PATHS[path].why; return typeof w === "function" ? w(v) : w; };
/** What a card says of a setting global to the runtime. */
const GLOBAL = say(" This setting is global to OpenClaw: it applies to every agent of OpenClaw on this machine, not only to the agents of one space.",
  " Ce réglage est global à OpenClaw : il vaut pour tous les agents d'OpenClaw de cette machine, pas seulement pour ceux d'un espace.");
const setArgs = (path, v) => ["config", "set", path, JSON.stringify(v), "--strict-json"];

/** The value of a path now: { set: true, value } or { set: false }; null when OpenClaw did not answer. */
async function current(path, signal) {
  const r = await ocJson(["config", "get", path, "--json"], { signal, timeout: 20000 });
  if (r.ok && r.json !== null && r.json !== undefined && !(typeof r.json === "object" && r.json?.ok === false)) return { set: true, value: r.json };
  if (r.json && typeof r.json === "object" && r.json.ok === false) return { set: false };
  if (r.code === 1 && !r.out.trim()) return { set: false };
  return null;
}

function undoArgs(path, before) {
  return before?.set ? setArgs(path, before.value) : ["config", "unset", path];
}

/** runtime.config-set (`unset` false) and runtime.config-unset (`unset` true, no value: the setting taken out). */
const setting = unset => ({
  id: unset ? "runtime.config-unset" : "runtime.config-set",
  validate(a) {
    const p = [];
    for (const k of Object.keys(a ?? {})) if (k !== "path" && (unset || k !== "value")) p.push(`unknown argument ${k}`);
    if (typeof a?.path !== "string" || CREDENTIAL.test(a.path)) p.push("this setting cannot be changed by the game");
    else if (!Object.hasOwn(PATHS, a.path)) p.push(`path must be one of ${Object.keys(PATHS).join(", ")}`);
    else if (unset) {}
    else if (typeof a.value !== "string" || a.value.length > 500 || valueOf(a) === undefined) p.push(`value of ${a.path} must be ${PATHS[a.path].hint}`);
    return p;
  },
  async probe(a) {
    const before = await current(a.path);
    if (unset) return { before, dryRun: null };
    const dry = await oc([...setArgs(a.path, valueOf(a)), "--dry-run"], { timeout: 20000 });
    return { before, dryRun: { ok: dry.ok, ...(dry.ok ? {} : { error: why(dry, "OpenClaw refused this value") }) } };
  },
  plan(a, probe) {
    const v = unset ? undefined : valueOf(a), before = probe?.before;
    const command = shown(unset ? unsetArgs(a.path) : setArgs(a.path, v));
    const same = unset ? before && !before.set : before?.set && JSON.stringify(before.value) === JSON.stringify(v);
    const undo = undoArgs(a.path, before);
    const effect = whyOf(a.path, v), global = PATHS[a.path].global ? GLOBAL : null;
    const now = say(before?.set ? ` (now ${JSON.stringify(before.value)})` : " (not set now)", before?.set ? ` (aujourd'hui ${JSON.stringify(before.value)})` : " (pas réglé aujourd'hui)");
    return {
      summary: unset ? `Unset ${a.path} in OpenClaw` : `Set ${a.path} to ${JSON.stringify(v)} in OpenClaw`,
      title: say(`Change an OpenClaw setting: ${a.path}`, `Changer un réglage d'OpenClaw : ${a.path}`),
      body: unset ? say(
        `OpenClaw's setting ${a.path} is taken out${now.en}: OpenClaw's own default applies again.${global?.en ?? ""}${effect?.en ?? ""}`,
        `Le réglage ${a.path} d'OpenClaw est retiré${now.fr} : le réglage par défaut d'OpenClaw s'applique de nouveau.${global?.fr ?? ""}${effect?.fr ?? ""}`) : say(
        `OpenClaw's setting ${a.path} becomes ${JSON.stringify(v)}${now.en}.${global?.en ?? ""}${effect?.en ?? ""} OpenClaw checked the change first and wrote nothing.`,
        `Le réglage ${a.path} d'OpenClaw passe à ${JSON.stringify(v)}${now.fr}.${global?.fr ?? ""}${effect?.fr ?? ""} OpenClaw a vérifié le changement d'abord, sans rien écrire.`),
      command,
      writes: [`OpenClaw's config: ${a.path}${PATHS[a.path].global ? " (every agent of OpenClaw)" : ""}`],
      reversible: true,
      dryRun: probe?.dryRun ?? null,
      ...(same ? { already: true } : {}),
      undo: { how: "auto", command: shown(undo), text: say("The game puts the value before back.", "Le jeu remet la valeur d'avant.") },
      ...(probe?.dryRun && !probe.dryRun.ok ? { blocked: say(`OpenClaw refuses this value: ${probe.dryRun.error}`, `OpenClaw refuse cette valeur : ${probe.dryRun.error}`) } : {}),
    };
  },
  async run(a, { signal, log } = {}) {
    const before = await current(a.path, signal);
    if (!before) return { ok: false, error: "openclaw config get did not answer" };
    const r = await oc(unset ? unsetArgs(a.path) : setArgs(a.path, valueOf(a)), { signal, timeout: 30000 });
    log?.(r.ok ? "setting changed" : "setting not changed", { path: a.path });
    return r.ok ? { ok: true, path: a.path, before } : { ok: false, error: why(r, "openclaw config set failed") };
  },
  async verify(a) {
    const now = await current(a.path);
    if (unset) return { ok: !!now && !now.set };
    return { ok: !!now?.set && JSON.stringify(now.value) === JSON.stringify(valueOf(a)) };
  },
  /** Puts the value before back. `ctx.result` is the result of the run being undone. */
  async undo(a, { result, signal, log } = {}) {
    if (!result?.ok || !result.before) return { ok: false, error: "nothing to undo" };
    const r = await oc(undoArgs(a.path, result.before), { signal, timeout: 30000 });
    log?.(r.ok ? "setting put back" : "setting not put back", { path: a.path });
    return r.ok ? { ok: true } : { ok: false, error: why(r, "openclaw config failed") };
  },
});

export default setting(false);
export const unset = setting(true);
