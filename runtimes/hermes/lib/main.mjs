// The main agent of Hermes, its default profile (docs/standards/alta-chart-extensions-0.2.md §9, "The main agent"):
// agent.render { agent: "main", name } (executor agent.render-main) and the check `identity`.
//
// Hermes has no field for an agent's name: what an agent reads about itself is ~/.hermes/SOUL.md, first in every
// conversation (seen on v1.0.8: the app's, a channel's, a job's). Its installer writes one that starts with "You are Hermes
// Agent, built by Nous Research." So the name goes in that sentence, "You are <name>, the main agent. You run on Hermes
// Agent, built by Nous Research.", and the rest of the file stays; a SOUL.md the owner wrote gets that sentence as a first
// line of its own. A running gateway reads the file at each new conversation: nothing restarts.
//
// The file before goes to ~/.local/share/archive/<date>/hermes/ (a copy); the undo puts it back when SOUL.md still is
// what was written here.

import { constants, existsSync, readFileSync } from "node:fs";
import { copyFile, mkdir, rename, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { archiveSlot } from "../../../server/lib/charts.mjs";
import { hermesHome, say } from "./hm.mjs";

/** A name: letters, digits, spaces and . ' _ -, 40 characters at most. */
export const NAME = /^[\p{L}\p{N}][\p{L}\p{N} .'_-]{0,39}$/u;
const OWN = "You are Hermes Agent, built by Nous Research.";
const LINE = /^You are (.{1,40}), the main agent\. You run on Hermes Agent, built by Nous Research\./mu;
const line = name => `You are ${name}, the main agent. You run on Hermes Agent, built by Nous Research.`;
const soul = () => join(hermesHome(), "SOUL.md");
const read = f => { try { return readFileSync(f, "utf8"); } catch { return null; } };

/** The name in a SOUL.md (pure), or null. */
export const nameIn = text => LINE.exec(text ?? "")?.[1] ?? null;
/** A SOUL.md with this name (pure): its sentence changed, the installer's replaced, else a first line. */
export function withName(text, name) {
  if (LINE.test(text)) return text.replace(LINE, () => line(name));
  if (text.includes(OWN)) return text.replace(OWN, () => line(name));
  return text.trim() ? `${line(name)}\n\n${text}` : `${line(name)}\n`;
}
/** The main agent's name, or null when it has none. */
export const mainName = () => nameIn(read(soul()));

const clean = i => (typeof i?.name === "string" ? i.name.trim() : "");
async function replace(file, text) {
  const tmp = `${file}.${process.pid}.tmp`;
  await writeFile(tmp, text, { mode: 0o600 });
  await rename(tmp, file);
}

export const naming = {
  validate(i) {
    const p = Object.keys(i ?? {}).filter(k => k !== "agent" && k !== "name").map(k => `unknown field ${k}`);
    if (!clean(i)) p.push("name is required");
    else if (!NAME.test(clean(i))) p.push("name: letters, digits, spaces and . ' _ - only, 40 characters at most");
    return p;
  },
  probe: () => ({ here: existsSync(join(hermesHome(), "config.yaml")), before: mainName() ?? "" }),
  plan(i, p) {
    const name = clean(i), before = p?.before;
    return {
      summary: `Name the main agent ${name}`,
      title: say(`Name the main agent ${name}`, `Nommer l'agent principal ${name}`),
      body: say(`Hermes' main agent takes the name ${name}${before ? ` (now ${before})` : ""}.`, `L'agent principal de Hermes prend le nom ${name}${before ? ` (aujourd'hui ${before})` : ""}.`),
      command: "",
      writes: ["~/.hermes/SOUL.md: the sentence with its name only (a copy is kept in ~/.local/share/archive first)"],
      reversible: true,
      undo: { how: "auto", text: before ? say(`The name ${before} comes back.`, `Le nom ${before} revient.`) : say("The name is taken away.", "Le nom est retiré.") },
      ...(before === name ? { already: true, writes: [] } : {}),
      ...(p?.here === false ? { blocked: say("Hermes is not on this machine yet.", "Hermes n'est pas encore sur cette machine.") } : {}),
    };
  },
  /** @param {any} i @param {import("../../lib/home.mjs").RunCtx} [ctx] */
  async run(i, { log } = {}) {
    const p = naming.validate(i);
    if (p.length) return { ok: false, error: p.join("; ") };
    if (!naming.probe().here) return { ok: false, error: "Hermes is not on this machine yet" };
    const file = soul(), text = read(file), next = withName(text ?? "", clean(i));
    const before = nameIn(text) ?? "";
    if (text === next) return { ok: true, changed: false, before };
    let kept;
    if (text !== null) {
      const slot = archiveSlot("hermes");
      kept = join(slot.dir, `main-SOUL.md.${slot.stamp}`);
      await mkdir(slot.dir, { recursive: true, mode: 0o700 });
      await copyFile(file, kept, constants.COPYFILE_EXCL);
    }
    await replace(file, next);
    log?.("SOUL.md: the name set");
    return { ok: true, changed: true, before, ...(kept ? { kept } : {}) };
  },
  check: i => ({ ok: !naming.validate(i).length && mainName() === clean(i) }),
  /** @param {any} i @param {import("../../lib/home.mjs").RunCtx} [ctx] */
  async undo(i, { result, log } = {}) {
    if (!result?.ok || result.changed !== true) return { ok: false, error: "nothing to undo" };
    const file = soul(), before = typeof result.kept === "string" && basename(result.kept).includes("SOUL") ? read(result.kept) : null;
    if (before === null) return { ok: false, error: "the file before is not in the archive" };
    if (read(file) !== withName(before, clean(i))) return { ok: false, error: "SOUL.md changed since: left as it is" };
    await replace(file, before);
    log?.("SOUL.md is as before");
    return { ok: true };
  },
};

/** check `identity {}`: the main agent reads its name in SOUL.md. */
export function identityCheck(via = "") {
  const n = mainName();
  return n ? { status: "pass", detail: `name set in SOUL.md: ${n}${via}` } : { status: "fail", detail: `no name in ~/.hermes/SOUL.md${via}` };
}
