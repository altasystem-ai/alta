// Alta World's extension of a chart (docs/standards/alta-world-extension-0.1.md): what a chart carries for the game, under
// `extensions["alta.world"]`. The protocol checks only the envelope (core/charts/extensions.ts); this file says what is
// inside and checks it with the game's own standards: the entity that appears on the map (`spawn`), the quests it adds
// (`quests`, alta.quests or a branch of alta.game), its universe (`universe`, alta.universe), its cutscene (`scene`,
// alta.cinematics), the quest skills it needs (`requires.skills`), and the game's words for the steps of its install
// plan (`words`). Data only: nothing here is run, and nothing here changes what the chart does on the machine.
//
// Importing this file registers the validator (the game's composition points import it: the server through
// core/quests/from-chart.ts, the SDK, the CLI through the SDK).

import { AGENT_ROLES, ENTITY_KINDS } from "../platform/entities";
import type { Chart } from "../charts/chart";
import { extensionField, registerExtension, type ExtensionProblem, type ExtensionValidator } from "../charts/extensions";
import { isGeneratedStepId } from "../charts/plan-ids";
import { checkFragment, checkGame, FROM_ITEM_WORDS, FROM_WORDS, type Branch, type Game, type QuestFragment, type Skill } from "../quests/standard";
import { checkScene, type Cutscene } from "../cinematics/cinematics";
import { checkPack, type UniversePack } from "../universe/pack";
import { withAsked } from "../charts/asked";
import { needsOf } from "../charts/needs";
import { renderable } from "../quests/renderable";
import type { AgentRole, EntityKind } from "../worldmodel/types";

export const WORLD_EXTENSION_ID = "alta.world";

/** The words the game gives one generated step of a chart's install plan, by id (as a quest's `from` does). */
export interface StepWords {
  title?: { en: string; fr?: string }; hint?: { en: string; fr?: string }; ask?: { en: string; fr?: string };
  choices?: { id: string; label?: { en: string; fr?: string }; hint?: { en: string; fr?: string } }[];
  inputs?: { id: string; label?: { en: string; fr?: string }; hint?: { en: string; fr?: string } }[];
}
/** `extensions["alta.world"]` of a chart. */
export interface WorldExtension {
  /** The entity the chart adds to the map once installed: never a core entity. */
  spawn?: { entity: { id: string; kind: EntityKind; name: string; role?: AgentRole } };
  /** Quests it adds: an alta.quests/0.2 or 0.3 fragment, or a branch of alta.game. */
  quests?: QuestFragment | Branch;
  /** A universe pack (alta.universe/0.1). */
  universe?: UniversePack;
  /** The cutscene played once it is installed (alta.cinematics/0.1). */
  scene?: Cutscene;
  /** What the player must have earned in the game before it is offered: quest skills (alta.game `skills`). */
  requires?: { skills: Skill["id"][] };
  /** The game's words for the generated steps of its install plan, by step id (alta-chart §15). */
  words?: Record<string, StepWords>;
}
/** The fields of the extension, closed. */
export const WORLD_EXTENSION_KEYS = ["$comment", "spawn", "quests", "universe", "scene", "requires", "words"] as const;

/** What the caller gives the validator (ChartEnv.apps["alta.world"]): the game the quests join, and the universe's environment. */
export interface WorldEnv {
  /** Quest uids of the game (a chart's quests must not collide). */
  questUids?: Set<string>;
  /** When given, the chart's quest fragment must merge into it. */
  game?: Game;
  /** The neutral words, the other universes' names and the denied words, for the purity of a universe pack. */
  neutralTokens?: Set<string>;
  otherNames?: string[];
  denylist?: string[];
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const isEnText = (x: unknown) => isObj(x) && typeof x.en === "string";

/** The World extension of a chart, or undefined. */
export const worldOf = (c: Pick<Chart, "extensions"> | null | undefined): WorldExtension | undefined => {
  const x = c?.extensions?.[WORLD_EXTENSION_ID];
  return isObj(x) ? (x as WorldExtension) : undefined;
};

/** Every step id the install plan of a chart may generate, on some machine; undefined when the chart cannot be planned. */
export function generatedStepIds(c: Chart): Set<string> | undefined {
  try {
    const f = { chart: c.id, parts: (c.parts ?? []).map(p => p.id), needs: Object.keys(needsOf(c)), values: Object.keys(c.values ?? {}), signins: Object.keys(withAsked(c).signins ?? {}), ready: true as const };
    return new Set(renderable(c, f, true).keys());
  } catch { return undefined; }
}

/** The problems of `extensions["alta.world"]` (rules `world.*`), each with its field under the extension. */
export function worldProblems(w: Record<string, unknown>, chart: Record<string, unknown>, env: WorldEnv = {}): ExtensionProblem[] {
  const F = extensionField(WORLD_EXTENSION_ID);
  const out: ExtensionProblem[] = [];
  const say = (rule: string, field: string, msg: string) => out.push({ rule, field: field ? `${F}.${field}` : F, msg });
  const id = String(chart.id ?? "");
  for (const k of Object.keys(w)) if (!(WORLD_EXTENSION_KEYS as readonly string[]).includes(k)) say("world.extension", k, `unknown key ${k}; this object accepts ${WORLD_EXTENSION_KEYS.filter(x => x !== "$comment").join(", ")}`);

  // ---- what appears in the world
  if (w.spawn !== undefined) {
    const e = (isObj(w.spawn) ? w.spawn.entity : undefined) as Record<string, unknown> | undefined;
    if (!isObj(e) || typeof e.id !== "string" || !e.id || e.id.startsWith("agent:") || e.id === "core") say("world.spawn", "spawn.entity.id", "an id that does not hide a core entity");
    if (!isObj(e) || !(ENTITY_KINDS as readonly unknown[]).includes(e.kind) || e.kind === "core" || e.kind === "agent") say("world.spawn", "spawn.entity.kind", "a neutral kind other than core and agent");
    if (isObj(e) && e.role !== undefined && !(AGENT_ROLES as readonly unknown[]).includes(e.role)) say("world.spawn", "spawn.entity.role", "a known role");
  }
  // ---- quests
  if (w.quests !== undefined) {
    if (!isObj(w.quests)) say("world.quests", "quests", "an alta.quests fragment, or a branch of alta.game");
    else {
      const q0 = w.quests as unknown as QuestFragment;
      for (const q of Array.isArray(q0.quests) ? q0.quests : []) {
        if (!q?.uid?.includes(`.${id}.`) && !q?.uid?.startsWith(`${id}.`)) say("world.quest-uid", "quests", `${q?.uid}: a chart's quest uid carries its id`);
        if (env.questUids?.has(q?.uid)) say("world.quest-uid", "quests", `${q.uid}: already in the game`);
      }
      const sub = /^alta\.quests\/0\.[23]$/.test(String(q0.schema))
        ? (env.game ? checkFragment(q0, env.game) : [])
        : checkGame({ schema: "alta.game/0.3", langs: ["en"], branches: [w.quests as unknown as Branch] });
      for (const x of sub) say("world.quests", "quests", x);
    }
  }
  // ---- universe, scene
  if (w.universe !== undefined) {
    // Without the game, the quests its guide names are taken as they are (only the shape is checked).
    const ob = isObj(w.universe) && isObj(w.universe.onboarding) ? w.universe.onboarding : {};
    const named = [...(Array.isArray(ob.beats) ? ob.beats : []).flatMap(x => (isObj(x) ? [x.quest, x.track] : [])), ...Object.keys(isObj(ob.cutscenes) ? ob.cutscenes : {})].filter((x): x is string => typeof x === "string");
    const pk = checkPack(w.universe, { questUids: env.game ? env.questUids ?? new Set() : new Set(named), neutralTokens: env.neutralTokens ?? new Set(), otherNames: env.otherNames ?? [], denylist: env.denylist ?? [] });
    for (const x of pk) say("world.universe", "universe", x);
  }
  if (w.scene !== undefined) for (const x of checkScene(id, w.scene as Cutscene)) say("world.scene", "scene", x);
  // ---- requires
  if (w.requires !== undefined) {
    const r = w.requires;
    if (!isObj(r)) say("world.requires", "requires", "{ \"skills\": [ … ] }: the quest skills the player has earned");
    else {
      for (const k of Object.keys(r)) if (k !== "$comment" && k !== "skills") say("world.extension", `requires.${k}`, `unknown key ${k}; this object accepts skills`);
      if (!Array.isArray(r.skills) || !r.skills.length || r.skills.some(s => typeof s !== "string" || !s)) say("world.requires", "requires.skills", "a list of quest skills");
    }
  }
  // ---- the game's words for the generated steps of the chart's install plan
  if (w.words !== undefined) {
    if (!isObj(w.words)) say("world.words", "words", "an object of words by generated step id: { \"consent\": { \"title\": { … } } }");
    else {
      const known = generatedStepIds(chart as unknown as Chart);
      for (const [sid, s] of Object.entries(w.words)) {
        if (sid === "$comment") continue;
        const at = `words.${sid}`;
        if (!isGeneratedStepId(sid)) { say("world.words", at, `${sid} is not a step the install plan generates (consent, need-<id>, value-<id>, signin-<id>, part-<id>, place-<agent>, requires-<chart>, ready-<n>)`); continue; }
        if (known && !known.has(sid)) { say("world.words", at, `${sid}: this chart's install plan has no such step`); continue; }
        if (!isObj(s)) { say("world.words", at, "the words of the step: { title?, hint?, ask?, choices?, inputs? }"); continue; }
        const extra = Object.keys(s).filter(k => k === "id" || !(FROM_WORDS as readonly string[]).includes(k));
        if (extra.length) say("world.words", at, `a generated step takes words only (${FROM_WORDS.slice(1).join(", ")}), not ${extra.join(", ")}`);
        if (sid === "consent" && s.hint !== undefined) say("world.words", `${at}.hint`, "the consent keeps its hint (what the chart asks for); give its title only");
        for (const k of ["title", "hint", "ask"] as const) if (s[k] !== undefined && !isEnText(s[k])) say("world.words", `${at}.${k}`, `${k} is a text with English`);
        for (const k of ["choices", "inputs"] as const) {
          const l = s[k];
          if (l === undefined) continue;
          if (!Array.isArray(l) || l.some(x => !isObj(x) || typeof x.id !== "string")) { say("world.words", `${at}.${k}`, `${k} is a list of { id, label?, hint? }`); continue; }
          for (const x of l as Record<string, unknown>[]) {
            const more = Object.keys(x).filter(y => !(FROM_ITEM_WORDS as readonly string[]).includes(y));
            if (more.length) say("world.words", `${at}.${k}`, `${x.id} takes words only (label, hint), not ${more.join(", ")}`);
            for (const y of ["label", "hint"] as const) if (x[y] !== undefined && !isEnText(x[y])) say("world.words", `${at}.${k}`, `${x.id}: ${y} is a text with English`);
          }
        }
      }
    }
  }
  return out;
}

/** The validator the game registers for its extension. */
export const WORLD_EXTENSION: ExtensionValidator = {
  id: WORLD_EXTENSION_ID,
  standard: "docs/standards/alta-world-extension-0.1.md",
  problems: (value, ctx) => worldProblems(value, ctx.chart, (ctx.app ?? {}) as WorldEnv),
};

registerExtension(WORLD_EXTENSION);
