// Forged worlds on the server (lot W): the store of packs under the game's folder, their check by the SDK, and the
// forge itself. The forge library is tools/forge (TypeScript, built on demand into tools/forge/dist/lib.js).
//
// The outbound call to the Claude API happens only when all of these hold: the owner started the server with
// --allow-forge (capability `forge`, checked by the route table), the player ticked the agreement under the exact text
// (`consent: true` in the request), the server is not in a sandbox (ALTA_SANDBOX: tests) and ALTA_FORGE_FAKE is not
// set. Otherwise the offline forge runs: nothing leaves the machine. The key (ANTHROPIC_API_KEY) is read here, passed
// in a header by the library, and scrubbed from anything this module returns.

import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, SAVE_DIR } from "../lib/paths.mjs";

const flagOn = v => !!v && v !== "0" && v !== "false";

/** Whether the forge stays offline (tests, sandbox, or asked). */
export const forgeOffline = (env = process.env) => flagOn(env.ALTA_FORGE_FAKE) || env.ALTA_SANDBOX === "1";

let libP;
/** The forge library, built when stale. */
export function forgeLib() {
  libP ??= (async () => {
    const { ensureForge } = await import(pathToFileURL(join(ROOT, "tools", "forge", "build.mjs")).href);
    return import(pathToFileURL((await ensureForge()).lib).href);
  })().catch(e => { libP = undefined; throw e; });
  return libP;
}

/** Removes a secret from any value about to leave the server (belt and braces: it is never put in). */
export function scrub(value, secret) {
  if (!secret || secret.length < 8) return value;
  const s = JSON.stringify(value);
  return s.includes(secret) ? JSON.parse(s.split(secret).join("[hidden]")) : value;
}

const problemText = p => (p.field && !p.message.startsWith(p.field) ? `${p.field}: ${p.message}` : p.message);

/**
 * @param {{ dir?: string, env?: NodeJS.ProcessEnv, fetchFn?: typeof fetch }} [opts]
 */
export function createUniverses({ dir = join(SAVE_DIR, "universes"), env = process.env, fetchFn } = {}) {
  let baseEnvP;
  const key = () => env.ANTHROPIC_API_KEY ?? "";
  let busy = false;

  async function ctx() {
    const lib = await forgeLib();
    baseEnvP ??= lib.repoEnv([]).catch(e => { baseEnvP = undefined; throw e; });
    const base = await baseEnvP;
    const store = lib.createStore(dir);
    return { lib, store, envFor: but => ({ ...base, otherNames: [...base.otherNames, ...store.names(but)] }) };
  }

  const summary = s => ({
    id: s.id, name: s.pack.manifest?.name, tagline: s.pack.manifest?.tagline, state: s.state, by: s.by, at: s.at,
    ok: s.check.ok, problems: s.check.problems.map(problemText), axes: Object.keys(s.variants),
  });
  const full = s => ({ ...summary(s), pack: s.pack, variants: s.variants });

  return {
    async info() {
      const lib = await forgeLib();
      const offline = forgeOffline(env);
      return { mode: offline ? "offline" : "claude", model: offline ? null : lib.MODEL, keySet: !!key(), axes: lib.AXES, limits: { min: lib.MIN_DESCRIPTION, max: lib.MAX_DESCRIPTION } };
    },
    /** Every forged world (summaries), and the active ones whole (the client registers them). */
    async list() {
      const { store, envFor } = await ctx();
      const all = store.ids().map(id => store.read(id, envFor(id))).filter(Boolean);
      return scrub({ packs: all.map(summary), active: all.filter(s => s.state === "active" && s.check.ok).map(full) }, key());
    },
    async get(id) {
      const { store, envFor } = await ctx();
      const s = store.read(id, envFor(id));
      if (!s) throw Object.assign(new Error("unknown world"), { status: 404 });
      return scrub(full(s), key());
    },
    async setState(id, state) {
      const { store, envFor } = await ctx();
      try { return scrub(full(store.setState(id, state, envFor(id))), key()); }
      catch (e) { throw Object.assign(new Error(e.message), { status: e.status ?? 500, body: { error: e.message, ...(e.problems ? { problems: e.problems.map(problemText) } : {}) } }); }
    },
    /** Forges a draft from a description the player agreed to send. */
    async forge(body) {
      if (body?.consent !== true) throw Object.assign(new Error("consent"), { status: 400, body: { error: "the player's agreement to send this text is required (consent: true)" } });
      if (busy) throw Object.assign(new Error("busy"), { status: 409, body: { error: "a world is already being forged" } });
      busy = true;
      try {
        const { lib, store, envFor } = await ctx();
        const offline = forgeOffline(env);
        let r;
        try {
          r = await lib.forge(body.description, { env: envFor(), source: offline ? "fake" : "claude", axes: body.axes, apiKey: offline ? undefined : key(), fetchFn });
        } catch (e) {
          const status = e?.status ?? 500;
          throw Object.assign(new Error("forge"), { status, body: scrub({ error: status === 500 ? "the forge failed" : e.message }, key()) });
        }
        if (!r.check.ok) throw Object.assign(new Error("refused"), { status: 422, body: scrub({ error: "the forged world does not pass its check", problems: r.check.problems.map(problemText) }, key()) });
        store.saveDraft(r.pack, r.variants, r.by);
        return scrub({ ...full({ id: r.id, state: "draft", by: r.by, at: new Date().toISOString(), pack: r.pack, variants: r.variants, check: r.check }), mode: offline ? "offline" : "claude" }, key());
      } finally { busy = false; }
    },
  };
}
