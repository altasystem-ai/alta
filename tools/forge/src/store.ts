// Where forged worlds live: one folder per world under the game's own folder (<save dir>/universes/<id>/), in the
// pack folder layout (`alta check` reads it as is), with `state.json` beside it. States: draft (forged, previewed),
// active (in the switcher), archived (hidden, kept). Nothing is ever deleted: archiving is the only way out.

import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { assemblePack, type UniversePack } from "../../../packages/sdk/src/world/index";
import { checkForged, type ForgeCheck, type ForgeEnv } from "./check";
import { packFiles } from "./forge";
import { AXES, type Axis } from "./spec";

export type PackState = "draft" | "active" | "archived";
export interface StateFile { schema: "alta.forge-state/0.1"; state: PackState; by: string; history: { state: PackState; at: string }[] }
export interface Stored { id: string; state: PackState; by: string; pack: UniversePack; variants: Partial<Record<Axis, unknown>>; check: ForgeCheck; at: string }

const ID = /^[a-z][a-z0-9-]{1,31}$/;
const readJson = (p: string) => JSON.parse(readFileSync(p, "utf8"));
/** Written aside, then moved in place: a reader never sees half a file. */
function writeJson(p: string, v: unknown) {
  const tmp = `${p}.tmp-${process.pid}`;
  writeFileSync(tmp, JSON.stringify(v, null, 2) + "\n", { mode: 0o600 });
  renameSync(tmp, p);
}

export function createStore(dir: string) {
  const folder = (id: string) => {
    if (!ID.test(id)) throw Object.assign(new Error("unknown world"), { status: 404 });
    return join(dir, id);
  };
  const ids = (): string[] => (existsSync(dir) ? (readdirSync(dir) as string[]).filter((d: string) => ID.test(d) && existsSync(join(dir, d, "state.json"))).sort() : []);

  function read(id: string, env: ForgeEnv): Stored | null {
    const d = folder(id);
    if (!existsSync(join(d, "state.json"))) return null;
    let st: StateFile;
    // A state file that cannot be read hides its world only, never the others.
    try { st = readJson(join(d, "state.json")); } catch { return null; }
    const get = (name: string) => (existsSync(join(d, name)) ? readJson(join(d, name)) : undefined);
    let pack: UniversePack, variants: Partial<Record<Axis, unknown>> = {};
    try {
      pack = assemblePack(get);
      for (const a of AXES) { const v = get(`onboarding.${a}.json`); if (v !== undefined) variants[a] = v; }
    } catch { return null; }
    // Checked again at every read: a file changed by hand is refused like any other. Its own name is not "taken".
    const own = [pack.manifest?.id, pack.manifest?.name].filter(Boolean).map(s => String(s).toLowerCase());
    const check = checkForged(pack, variants, { ...env, otherNames: env.otherNames.filter(n => !own.includes(n.toLowerCase())) });
    return { id, state: st.state, by: st.by, pack, variants, check, at: st.history?.[0]?.at ?? "" };
  }

  return {
    dir,
    ids,
    /** Ids and names of the worlds there, except `but` (another world must not take them). */
    names(but?: string): string[] {
      return ids().filter(id => id !== but).flatMap(id => {
        try { const m = readJson(join(dir, id, "universe.json")); return [m.id, m.name].filter(Boolean); } catch { return [id]; }
      });
    },
    read,
    list(env: ForgeEnv): Stored[] { return ids().map(id => read(id, env)).filter((x): x is Stored => !!x); },
    /** Writes a forged world as a draft. Refuses to overwrite one that is there (a new id is the forge's job). */
    saveDraft(pack: UniversePack, variants: Partial<Record<Axis, unknown>>, by: string, now = new Date()): string {
      const id = pack.manifest.id;
      const d = folder(id);
      if (existsSync(join(d, "state.json"))) throw Object.assign(new Error("a world with this id is already there"), { status: 409 });
      mkdirSync(join(d, "copy"), { recursive: true, mode: 0o700 });
      for (const [name, v] of Object.entries(packFiles(pack, variants))) writeJson(join(d, name), v);
      writeJson(join(d, "state.json"), { schema: "alta.forge-state/0.1", state: "draft", by, history: [{ state: "draft", at: now.toISOString() }] } satisfies StateFile);
      return id;
    },
    /** Moves a world to a state. Only a world that passes its check becomes active. */
    setState(id: string, state: PackState, env: ForgeEnv, now = new Date()): Stored {
      const s = read(id, env);
      if (!s) throw Object.assign(new Error("unknown world"), { status: 404 });
      if (state === "active" && !s.check.ok) throw Object.assign(new Error("this world does not pass its check"), { status: 422, problems: s.check.problems });
      const f = join(folder(id), "state.json");
      const st = readJson(f) as StateFile;
      if (st.state !== state) writeJson(f, { ...st, state, history: [...(st.history ?? []), { state, at: now.toISOString() }] });
      return { ...s, state };
    },
  };
}
export type ForgeStore = ReturnType<typeof createStore>;
