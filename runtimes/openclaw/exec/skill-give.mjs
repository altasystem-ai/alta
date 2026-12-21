// Executor skill.give: gives an agent a skill folder the server names ({ id, dir }: a skill made on this machine,
// alta-skill-0.1). OpenClaw reads an agent's own skills in its workspace, so the folder is copied there:
//
//   probe   openclaw agents list --json                          is the agent there
//   run     <dir> is copied to <home>/workspace-<agent>/skills/<id>/ (main: <home>/workspace/skills/<id>/); a folder
//           already there moves to ~/.local/share/archive/<date>/openclaw/ first, never deleted. Links are not copied.
//
// An agent that learned the skill itself (OpenClaw's Skill Workshop) has it in <home>/agents/<agent>/agent/workshop-skills/
// <id>/, and goes on learning there: the revision takes the place of that copy, since one in its workspace would hide it.
//
// No OpenClaw command is run to write: the skill is text in the agent's folder. Proof: its SKILL.md is there.

import { randomBytes } from "node:crypto";
import { existsSync, lstatSync, readdirSync, readFileSync } from "node:fs";
import { cp, mkdir, rename } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { HOME } from "../../../server/lib/paths.mjs";
import { runtimeHome } from "../../lib/home.mjs";
import { say } from "../lib/oc.mjs";
import { manifest } from "../lib/manifest.mjs";
import { learnedDir } from "../lib/skills.mjs";
import { AGENT, agentListed } from "./agent-chart.mjs";

const SKILL = /^[a-z0-9][a-z0-9-]{0,62}$/;
const folder = agent => (agent === "main" ? "workspace" : `workspace-${agent}`);
/** Where the agent gets it, under OpenClaw's home: its own learned copy when it has one, else its workspace. */
const place = (agent, id) => (learnedDir(agent, id) ? `agents/${agent}/agent/workshop-skills/${id}` : `${folder(agent)}/skills/${id}`);
const target = (agent, id) => join(runtimeHome(manifest).home, place(agent, id));
const shownTarget = (agent, id) => `${runtimeHome(manifest).shown}/${place(agent, id)}/`;
/** The one skill of the input that can be copied: { id, dir }, or null. */
const skillOf = a => {
  const k = Array.isArray(a?.skills) ? a.skills[0] : null;
  return k && typeof k.id === "string" && SKILL.test(k.id) && typeof k.dir === "string" && resolve(k.dir) === k.dir ? k : null;
};
const same = (a, b) => { try { return readFileSync(a, "utf8") === readFileSync(b, "utf8"); } catch { return false; } };

export default {
  id: "skill.give",
  validate(a) {
    return [
      ...Object.keys(a ?? {}).filter(k => !["skill", "agent", "revision"].includes(k)).map(k => `unknown argument ${k}`),
      ...(typeof a?.skill === "string" && SKILL.test(a.skill) ? [] : ["skill: a lowercase name"]),
      ...(typeof a?.agent === "string" && AGENT.test(a.agent) ? [] : ["agent: a lowercase id"]),
      ...(a?.revision === undefined || /^[1-9][0-9]{0,5}$/.test(String(a.revision)) ? [] : ["revision: a whole number from 1"]),
    ];
  },
  async probe(a) {
    const k = skillOf(a);
    if (!k) return { error: "no such skill in this machine's store" };
    const to = target(a.agent, k.id), scripts = join(k.dir, "scripts");
    return {
      id: k.id, scripts: existsSync(scripts) ? readdirSync(scripts).sort().slice(0, 8) : [], revision: a.revision ?? null, listed: a.agent === "main" ? true : await agentListed(a.agent),
      there: existsSync(to), same: same(join(k.dir, "SKILL.md"), join(to, "SKILL.md")),
    };
  },
  plan(a, probe) {
    const k = skillOf(a), id = k?.id ?? "?", scripts = probe?.scripts ?? [];
    const rev = probe?.revision ? say(`, version ${probe.revision}`, `, version ${probe.revision}`) : say("", "");
    const error = probe?.error ?? (probe?.listed === false ? `OpenClaw has no agent ${a.agent}` : null);
    return {
      summary: `Give the skill ${id} to the agent ${a.agent}`,
      title: say(`Give the skill ${id} to ${a.agent}`, `Donner la compétence ${id} à ${a.agent}`),
      body: say(
        `The skill ${id}${rev.en}, made on this machine, is copied into the agent's own folder, where OpenClaw reads its skills.${scripts.length ? ` It comes with scripts the agent may run: ${scripts.join(", ")}.` : " It is text the agent reads: nothing in it is run."}${probe?.there ? " The folder already there goes to the archive first." : ""}`,
        `La compétence ${id}${rev.fr}, fabriquée sur cette machine, est copiée dans le dossier de l'agent, là où OpenClaw lit ses compétences. ${scripts.length ? `Elle contient des scripts que l'agent peut lancer : ${scripts.join(", ")}.` : "C'est du texte que l'agent lit : rien n'y est exécuté."}${probe?.there ? " Le dossier déjà là part d'abord aux archives." : ""}`),
      command: `cp -R <${id}> ${shownTarget(a.agent, id)}`,
      writes: [shownTarget(a.agent, id)],
      reversible: false,
      undo: { how: "none", text: say("Giving an earlier version puts it back; the folder replaced is kept in the archive.", "Donner une version précédente la remet ; le dossier remplacé est gardé aux archives.") },
      ...(error ? { blocked: say(`Not possible: ${error}.`, `Pas possible : ${error}.`) } : {}),
      ...(probe?.there && probe?.same && !error ? { already: true } : {}),
    };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { log } = {}) {
    const k = skillOf(a);
    if (!k || !existsSync(join(k.dir, "SKILL.md"))) return { ok: false, error: "no such skill in this machine's store" };
    if (a.agent !== "main" && (await agentListed(a.agent)) !== true) return { ok: false, error: `OpenClaw has no agent ${a.agent}` };
    const to = target(a.agent, k.id);
    let archived = null;
    if (existsSync(to)) {
      const now = new Date().toISOString();
      const slot = join(HOME, ".local/share/archive", now.slice(0, 10), "openclaw");
      await mkdir(slot, { recursive: true, mode: 0o700 });
      archived = join(slot, `skill-${a.agent}-${k.id}.${now.slice(11, 23).replace(/[:.]/g, "")}-${randomBytes(3).toString("hex")}`);
      await rename(to, archived);
      log?.("the skill folder already there moved to the archive");
    }
    await mkdir(dirname(to), { recursive: true, mode: 0o700 });
    await cp(k.dir, to, { recursive: true, dereference: false, filter: src => !lstatSync(src).isSymbolicLink() });
    log?.("skill copied", { skill: k.id, agent: a.agent });
    return { ok: true, skill: k.id, agent: a.agent, ...(archived ? { archived } : {}) };
  },
  async verify(a) {
    const k = skillOf(a);
    return { ok: !!k && existsSync(join(target(a.agent, k.id), "SKILL.md")) };
  },
};
