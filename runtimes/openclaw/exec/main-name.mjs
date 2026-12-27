// agent.render { agent: "main", name } (executor agent.render-main): gives the main agent (OpenClaw's agent `main`)
// the name the owner chose (alta-chart §9, "The main agent"). Commands seen in `openclaw agents --help` of OpenClaw
// 2026.12.2:
//
//   probe   openclaw agents list --json                                     the name before (`identityName` of main)
//   run     openclaw agents set-identity --agent main --name <name> --json
//   undo    the same with the name before; when there was none, openclaw config unset agents.entries.main.identity.name
//
// `set-identity` writes the name into OpenClaw's config (`agents.entries.main.identity`, docs/cli/agents.md "Set
// identity"); it does NOT write ~/.openclaw/workspace/IDENTITY.md (docs/DO-IT.md §5, P-1). That file is what the agent
// reads about itself at each session, and OpenClaw's template leaves its Name field as a hint ("_(pick something you
// like)_"). So, once the config has the name, the game writes the same name into IDENTITY.md, its Name field only (the
// rest of the file is left as it is), after a copy of the file to ~/.local/share/archive/<date>/openclaw/ (never
// deleted). On a fresh install the file is not there yet: OpenClaw makes the workspace at the agent's first turn, with
// that template and a BOOTSTRAP.md that tells the agent it has no name and to ask for one. So the file is made here, with
// the name: OpenClaw keeps a file it finds, and seeds no BOOTSTRAP.md in a workspace whose identity is filled in
// (seen with OpenClaw 2026.12.2 and 2026.12.19). A file with no Name field is the owner's own: left as it is.
// The undo puts the config back as before, and the Name field back as it was when it still holds the line written (a
// file made here goes to the archive when nothing changed in it).
// Proof: `verify` reads both places; the `identity` check reads IDENTITY.md, what the agent itself reads.
//
// The name is a value of argv (never a shell): letters, digits, spaces and . ' _ - only, 40 characters at most, never
// starting with "-" (it could be read as an option).

import { randomBytes } from "node:crypto";
import { constants, existsSync } from "node:fs";
import { copyFile, mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { HOME } from "../../../server/lib/paths.mjs";
import { identityPath, nameInText, newIdentity, putBack, setName } from "../lib/identity-md.mjs";
import { oc, ocJson, say, shown, why } from "../lib/oc.mjs";
import { runtimeHome } from "../../lib/home.mjs";
import { manifest } from "../lib/manifest.mjs";

export const NAME = /^[\p{L}\p{N}][\p{L}\p{N} .'_-]{0,39}$/u;
const setArgs = name => ["agents", "set-identity", "--agent", "main", "--name", name, "--json"];

/** The name of main now: a string ("" when none), or null when OpenClaw did not answer (`said`: its error line). */
async function nameNow(signal, said) {
  const r = await ocJson(["agents", "list", "--json"], { signal, timeout: 20000 });
  const list = Array.isArray(r.json) ? r.json : Array.isArray(r.json?.agents) ? r.json.agents : null;
  if (!r.ok || !list) { said?.(r); return null; }
  const main = list.find(x => x?.id === "main");
  return main ? String(main.identityName ?? "") : "";
}

/** A command that failed: its own error line in the run's log, as an "Error:" line the page shows (core/runs/card.ts). */
const failed = (r, fallback, log) => { const w = why(r, fallback); if (!r.aborted) log?.(/^Error:/.test(w) ? w : `Error: ${w}`); return w; };

const clean = a => String(a.name).trim();

/** Writes `text` in place of `file` (a temporary file then a rename: never half a file), keeping its mode. */
async function replaceFile(file, text) {
  const tmp = `${file}.game-${randomBytes(3).toString("hex")}`;
  await writeFile(tmp, text, { mode: (await stat(file)).mode & 0o777 });
  await rename(tmp, file);
}

/** A new path in today's archive for a copy of IDENTITY.md (its folder is made). */
async function archivePath() {
  const dir = join(HOME, ".local/share/archive", new Date().toISOString().slice(0, 10), "openclaw");
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const stamp = `${new Date().toISOString().slice(11, 23).replace(/[:.]/g, "")}-${randomBytes(3).toString("hex")}`;
  return join(dir, `IDENTITY.before-game.${stamp}.md`);
}

/** Sets IDENTITY.md's Name field; { line, block } to put it back, { created } for a file made here, or null when nothing was written. */
async function writeIdentityMd(name, log) {
  const file = identityPath(HOME);
  if (!existsSync(file)) {
    await mkdir(dirname(file), { recursive: true, mode: 0o700 });
    await writeFile(file, newIdentity(name), { mode: 0o600, flag: "wx" });
    log?.("IDENTITY.md made, with the name");
    return { created: true };
  }
  const text = await readFile(file, "utf8");
  if (nameInText(text) === name) return null;
  const next = setName(text, name);
  if (!next) { log?.("IDENTITY.md has no Name field: left as it is"); return null; }
  await copyFile(file, await archivePath(), constants.COPYFILE_EXCL);
  await replaceFile(file, next.text);
  log?.("IDENTITY.md: Name field set");
  return { line: next.line, block: next.block };
}

export default {
  id: "agent.render-main",
  validate(a) {
    const p = Object.keys(a ?? {}).filter(k => k !== "name").map(k => `unknown argument ${k}`);
    if (typeof a?.name !== "string" || !clean(a)) p.push("name is required");
    else if (!NAME.test(clean(a))) p.push("name: letters, digits, spaces and . ' _ - only, 40 characters at most");
    return p;
  },
  async probe() { return { before: await nameNow(), identityMd: existsSync(identityPath(HOME)) }; },
  plan(a, probe) {
    const name = clean(a), before = probe?.before;
    return {
      summary: `Name the main agent ${name}`,
      title: say(`Name the main agent ${name}`, `Nommer l'agent principal ${name}`),
      body: say(
        `OpenClaw's main agent takes the name ${name}${before ? ` (now ${before})` : ""}.`,
        `L'agent principal d'OpenClaw prend le nom ${name}${before ? ` (aujourd'hui ${before})` : ""}.`),
      command: shown(setArgs(name)),
      writes: ["OpenClaw's config: the identity of the agent main",
        `${runtimeHome(manifest).shown}/workspace/IDENTITY.md: ${probe?.identityMd ? "its Name line only (a copy is kept in ~/.local/share/archive first)" : "made, with the name"}`],
      reversible: true,
      undo: { how: "auto", text: before ? say(`The game gives back the name ${before}.`, `Le jeu remet le nom ${before}.`) : say("The game removes the name.", "Le jeu retire le nom.") },
      ...(before === null ? { blocked: say("OpenClaw does not answer: is it installed and started?", "OpenClaw ne répond pas : est-il installé et lancé ?") } : {}),
    };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { signal, log } = {}) {
    let error = "openclaw agents list did not answer";
    const before = await nameNow(signal, r => { error = failed(r, error, log); });
    if (before === null) return { ok: false, error };
    const r = await oc(setArgs(clean(a)), { signal, timeout: 30000 });
    log?.(r.ok ? "name set" : "name not set");
    if (!r.ok) return { ok: false, error: failed(r, "openclaw agents set-identity failed", log) };
    // The config has the name: IDENTITY.md follows. Without it the agent does not know its name: the run says so.
    let identityMd;
    try { identityMd = await writeIdentityMd(clean(a), log); } catch (e) {
      const error = `Error: IDENTITY.md not written (${e?.code ?? "unknown"})`;
      log?.(error);
      return { ok: false, error };
    }
    return { ok: true, before, ...(identityMd ? { identityMd } : {}) };
  },
  async verify(a) {
    let text;
    try { text = await readFile(identityPath(HOME), "utf8"); } catch { return { ok: false }; }
    return { ok: (nameInText(text) ?? clean(a)) === clean(a) && (await nameNow()) === clean(a) };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async undo(a, { result, signal, log } = {}) {
    if (!result?.ok || typeof result.before !== "string") return { ok: false, error: "nothing to undo" };
    const args = result.before ? setArgs(result.before) : ["config", "unset", "agents.entries.main.identity.name"];
    const r = await oc(args, { signal, timeout: 30000 });
    log?.(r.ok ? "name put back" : "name not put back");
    const md = result.identityMd;
    if (r.ok && md?.created) {
      try {
        const file = identityPath(HOME);
        if (existsSync(file) && await readFile(file, "utf8") === newIdentity(clean(a))) { await rename(file, await archivePath()); log?.("IDENTITY.md moved to the archive"); }
        else log?.("IDENTITY.md changed since: left as it is");
      } catch { log?.("IDENTITY.md not put back"); }
    } else if (r.ok && md && typeof md.line === "string" && typeof md.block === "string") {
      try {
        const file = identityPath(HOME);
        const back = existsSync(file) ? putBack(await readFile(file, "utf8"), md.line, md.block) : null;
        if (back !== null) { await replaceFile(file, back); log?.("IDENTITY.md: Name field put back"); }
        else log?.("IDENTITY.md changed since: left as it is");
      } catch { log?.("IDENTITY.md not put back"); }
    }
    return r.ok ? { ok: true } : { ok: false, error: why(r, "the name could not be put back") };
  },
};
