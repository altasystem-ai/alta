// Readable problems for Alta World's files (../explain.ts does the protocol's): where each message of the quest,
// onboarding, cinematics and universe validators is in the file, and its rule. "@altasystem/sdk/world" registers these
// tables when it is imported, with where a quest's steps are, the documents nested in a universe pack, and the parts
// of a chart's `alta.world` extension.

import { at, inputPath, join, key, registerExplain, STEP_RULES, stepPath, supportRule, type Ctx, type Doc, type Hit, type Locate, type Rule } from "../explain";

const GUIDES: Record<string, string> = {
  game: "docs/standards/alta-game-0.3.md", quests: "docs/standards/alta-game-0.3.md", onboarding: "docs/standards/alta-onboarding-0.3.md",
  cinematics: "docs/standards/alta-cinematics-0.1.md", universe: "docs/standards/alta-universe-0.1.md", "universe-folder": "docs/standards/alta-universe-0.1.md",
  missions: "docs/standards/missions.md", world: "docs/standards/alta-world-extension-0.1.md",
};
/** Where Alta World's extension sits in a chart, and its document. */
const WORLD_AT = 'extensions["alta.world"]';
const worldDoc = (c: Ctx): Doc => c.doc?.extensions?.["alta.world"];

/** Path of a branch, a quest or a step by its id, in a game, a fragment or a chart's branch. */
function branchPath(c: Ctx, id: string): string | undefined {
  const i = Array.isArray(c.doc?.branches) ? c.doc.branches.findIndex((b: Doc) => b?.id === id) : -1;
  return i >= 0 ? join(c.base, `branches[${i}]`) : undefined;
}
function questPath(c: Ctx, uid: string): string | undefined {
  if (Array.isArray(c.doc?.branches)) for (const [i, b] of c.doc.branches.entries()) {
    const j = Array.isArray(b?.quests) ? b.quests.findIndex((q: Doc) => q?.uid === uid) : -1;
    if (j >= 0) return join(c.base, `branches[${i}].quests[${j}]`);
  }
  const j = Array.isArray(c.doc?.quests) ? c.doc.quests.findIndex((q: Doc) => q?.uid === uid) : -1;
  return j >= 0 ? join(c.base, `quests[${j}]`) : undefined;
}
function questOf(c: Ctx, uid: string): Doc {
  for (const b of c.doc?.branches ?? []) for (const q of b?.quests ?? []) if (q?.uid === uid) return q;
  return (c.doc?.quests ?? []).find((q: Doc) => q?.uid === uid);
}
/** A quest by uid, a branch by id; "undefined" (a quest without uid) is the first quest that has none. */
function subjectPath(c: Ctx, s: string): string {
  const found = questPath(c, s) ?? branchPath(c, s);
  if (found) return found;
  if (typeof c.doc?.branch === "string" && c.doc.branch === s) return c.base; // a fragment: the branch it joins
  if (s === "undefined") {
    const quests: Doc[] = c.doc?.quests ?? [];
    const j = Array.isArray(quests) ? quests.findIndex(q => !q?.uid) : -1;
    if (j >= 0) return join(c.base, `quests[${j}]`);
    if (Array.isArray(c.doc?.branches)) for (const [i, b] of c.doc.branches.entries()) {
      const k = Array.isArray(b?.quests) ? b.quests.findIndex((q: Doc) => !q?.uid) : -1;
      if (k >= 0) return join(c.base, `branches[${i}].quests[${k}]`);
    }
  }
  return join(c.base, s);
}
const beatPath = (c: Ctx, id: string) => {
  const i = Array.isArray(c.doc?.beats) ? c.doc.beats.findIndex((b: Doc) => b?.id === id) : -1;
  return join(c.base, i >= 0 ? `beats[${i}]` : "beats");
};

// ---------------------------------------------------------------- rules, most specific first

const QUEST_RULES: Rule[] = [
  // `from` (RFC 0003 §4): "<uid>: from: …" and "<uid>/<step>: from: …".
  [/^(\S+): from needs alta\.game\/0\.3/, (m, c) => ({ field: join(subjectPath(c, m[1]), "from"), rule: "game.v3-field" })],
  [/^([^\s/:]+)\/([^\s:]+): from: /, (m, c) => ({ field: stepPath(c, m[1], m[2]), rule: "quest.from-step" })],
  [/^([^\s/:]+): from: \S+: (the \S+ \S+ is named by|ready is named by)/, (m, c) => ({ field: join(subjectPath(c, m[1]), "from"), rule: "quest.from-cover" })],
  [/^([^\s/:]+): from: \S+: (its steps wait for|\S+ and this quest require no other)/, (m, c) => ({ field: join(subjectPath(c, m[1]), "requires"), rule: "quest.from-order" })],
  [/^([^\s/:]+): from: (parts|signins|needs|values)\b/, (m, c) => ({ field: join(subjectPath(c, m[1]), "from", m[2]), rule: "quest.from" })],
  [/^([^\s/:]+): from: (chart|ready)\b/, (m, c) => ({ field: join(subjectPath(c, m[1]), "from", m[2]), rule: "quest.from" })],
  [/^([^\s/:]+): from: /, (m, c) => ({ field: join(subjectPath(c, m[1]), "from"), rule: "quest.from" })],
  [/^schema must be alta\.game/, (_, c) => ({ field: at(c, "schema"), rule: "game.schema" })],
  [/^schema must be alta\.quests/, (_, c) => ({ field: at(c, "schema"), rule: "quests.schema" })],
  [/^branches missing/, (_, c) => ({ field: at(c, "branches"), rule: "game.branches" })],
  [/^unknown branch (.*)$/, (_, c) => ({ field: at(c, "branch"), rule: "quests.branch" })],
  [/^branch id missing or repeated: (.*)$/, (m, c) => ({ field: join(branchPath(c, m[1]) ?? at(c, "branches"), "id"), rule: "branch.id" })],
  [/^quest uid missing or repeated: (.*)$/, (m, c) => ({ field: join(questPath(c, m[1]) ?? at(c, "quests"), "uid"), rule: "quest.uid" })],
  [/^(\S+): ids starting with _ are reserved/, (m, c) => ({ field: join(subjectPath(c, m[1]), "id"), rule: "branch.reserved-id" })],
  [/^(\S+): daily quests give at most/, (m, c) => ({ field: join(subjectPath(c, m[1]), "quests"), rule: "branch.daily-xp-cap" })],
  // The game's step kind `mission` (core/world/steps.ts, RFC 0009).
  [/^([^\s/:]+)\/([^\s:]+): a mission step needs mission\.brief/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "mission.brief"), rule: "step.mission-brief", guide: GUIDES.missions })],
  [/^([^\s/:]+)\/([^\s:]+): mission only on a mission step/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "mission"), rule: "step.mission-kind", guide: GUIDES.missions })],
  [/^([^\s/:]+)\/([^\s:]+): mission\.agent/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "mission.agent"), rule: "mission.agent", guide: GUIDES.missions })],
  [/^([^\s/:]+)\/([^\s:]+): mission\.brief/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "mission.brief"), rule: "mission.text", guide: GUIDES.missions })],
  [/^([^\s/:]+)\/([^\s:]+): host needs alta\.game\/0\.2/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "host"), rule: "game.v2-field" })],
  // alta.game/0.3: inputs, references, human, provenBy.
  [/^([^\s/:]+)\/([^\s:]+): (inputs|human|provenBy|cta|lead|a reference in run\.args) needs alta\.game\/0\.3/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), m[3].startsWith("a ref") ? "run.args" : m[3]), rule: "game.v3-field" })],
  // Steps: the protocol's rules, the step found in its quest.
  // The game's check types (core/world/checks.ts), before the protocol's steps.
  [/^([^\s/:]+)\/([^\s:]+): entity check/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "check"), rule: "check.entity" })],
  [/^([^\s/:]+)\/([^\s:]+): world check/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "check.kind"), rule: "check.world" })],
  [/^([^\s/:]+)\/([^\s:]+): seen check/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "check.key"), rule: "check.seen" })],
  ...STEP_RULES,
  // Quests: "<uid>: …".
  [/^(\S+): uid must start with the branch id/, (m, c) => ({ field: join(subjectPath(c, m[1]), "uid"), rule: "quest.uid-prefix" })],
  [/^(\S+): unknown type/, (m, c) => ({ field: join(subjectPath(c, m[1]), "type"), rule: "quest.type" })],
  [/^(\S+): steps missing/, (m, c) => ({ field: join(subjectPath(c, m[1]), "steps"), rule: "quest.steps" })],
  [/^(\S+): reward\.xp missing/, (m, c) => ({ field: join(subjectPath(c, m[1]), "reward.xp"), rule: "quest.reward" })],
  [/^(\S+): reset is required/, (m, c) => ({ field: join(subjectPath(c, m[1]), "reset"), rule: "quest.daily-reset" })],
  [/^(\S+): reset malformed/, (m, c) => ({ field: join(subjectPath(c, m[1]), "reset"), rule: "quest.reset" })],
  [/^(\S+): repeat only on/, (m, c) => ({ field: join(subjectPath(c, m[1]), "repeat"), rule: "quest.repeat" })],
  [/^(\S+): a \w+ quest needs at least one step proven by the machine/, (m, c) => ({ field: join(subjectPath(c, m[1]), "steps"), rule: "quest.machine-proof" })],
  [/^(\S+): a repeatable quest gives at most/, (m, c) => ({ field: join(subjectPath(c, m[1]), "reward.xp"), rule: "quest.repeatable-xp" })],
  [/^(\S+): an instant quest has one step/, (m, c) => ({ field: join(subjectPath(c, m[1]), Array.isArray(questOf(c, m[1])?.steps) && questOf(c, m[1]).steps.length !== 1 ? "steps" : "reward.xp"), rule: "quest.instant" })],
  [/^(\S+): a \w+ quest needs an origin/, (m, c) => ({ field: join(subjectPath(c, m[1]), "origin"), rule: "quest.origin" })],
  [/^(\S+): a repair quest is proven by an entity check/, (m, c) => ({ field: join(subjectPath(c, m[1]), "steps"), rule: "quest.repair-proof" })],
  [/^(\S+): a personal quest gives at most/, (m, c) => ({ field: join(subjectPath(c, m[1]), "reward.xp"), rule: "quest.personal-xp" })],
  [/^(\S+): (giver|act) \S+: /, (m, c) => ({ field: join(subjectPath(c, m[1]), m[2]), rule: "quest.unknown-name" })],
  [/^(\S+): skill \S+: no branch/, (m, c) => ({ field: join(subjectPath(c, m[1]), "reward.skills"), rule: "quest.unknown-name" })],
  [/^(\S+): requires (\S+): no quest/, (m, c) => ({ field: join(subjectPath(c, m[1]), "requires"), rule: "quest.requires" })],
  [/^([^\s/:]+)\/([^\s:]+): unknown field (\S+):/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), key(m[3])), rule: "quest.unknown-field" })],
  [/^(\S+): unknown field (\S+):/, (m, c) => ({ field: join(subjectPath(c, m[1]), key(m[2])), rule: "quest.unknown-field" })],
  [/^(\S+): already in the game/, (m, c) => ({ field: join(subjectPath(c, m[1]), "uid"), rule: "quest.uid-taken" })],
  [/^(\S+): (support[\w.-]*)/, (m, c) => supportRule(join(subjectPath(c, m[1]), m[2]), m[0])],
];

const ONBOARDING_RULES: Rule[] = [
  [/^schema must be alta\.onboarding/, (_, c) => ({ field: at(c, "schema"), rule: "onboarding.schema" })],
  [/^beats missing/, (_, c) => ({ field: at(c, "beats"), rule: "onboarding.beats" })],
  [/^beat id missing or repeated: (.*)$/, (m, c) => ({ field: join(beatPath(c, m[1]), "id"), rule: "beat.id" })],
  [/^cutscene for unknown quest (\S+)/, (m, c) => ({ field: join(at(c, "cutscenes"), key(m[1])), rule: "onboarding.cutscene-quest" })],
  [/^cutscene (\S+): title and recap/, (m, c) => ({ field: join(at(c, "cutscenes"), key(m[1]), "recap"), rule: "onboarding.cutscene-recap" })],
  [/^cutscene (\S+): video/, (m, c) => ({ field: join(at(c, "cutscenes"), key(m[1]), "video"), rule: "onboarding.cutscene-video" })],
  [/^([^\s:.]+)\.([^\s:]+): setup and cutscene need 0\.2/, (m, c) => ({ field: join(beatPath(c, m[1]), "steps", key(m[2])), rule: "onboarding.v2-field" })],
  [/^([^\s:.]+)\.([^\s:]+): setup id malformed/, (m, c) => ({ field: join(beatPath(c, m[1]), "steps", key(m[2]), "setup"), rule: "beat.setup-id" })],
  [/^([^\s:.]+)\.([^\s:]+): unknown scene/, (m, c) => ({ field: join(beatPath(c, m[1]), "steps", key(m[2]), "cutscene"), rule: "beat.scene", guide: GUIDES.cinematics })],
  [/^([^\s:.]+)\.([^\s:]+): input\.saves malformed/, (m, c) => ({ field: join(beatPath(c, m[1]), "steps", key(m[2]), "input.saves"), rule: "beat.input-saves" })],
  [/^([^\s:]+): unknown kind/, (m, c) => ({ field: join(beatPath(c, m[1]), "kind"), rule: "beat.kind" })],
  [/^([^\s:]+): unknown quest to track/, (m, c) => ({ field: join(beatPath(c, m[1]), "track"), rule: "beat.track" })],
  [/^([^\s:]+): unknown quest/, (m, c) => ({ field: join(beatPath(c, m[1]), "quest"), rule: "beat.quest" })],
  [/^([^\s:]+): unknown proof/, (m, c) => ({ field: join(beatPath(c, m[1]), "auto"), rule: "beat.auto" })],
  [/^([^\s:]+): the proof hosted needs 0\.2/, (m, c) => ({ field: join(beatPath(c, m[1]), "auto"), rule: "onboarding.v2-field" })],
  [/^variant (\S+): a host mode/, (_, c) => ({ field: at(c, "schema"), rule: "onboarding.variant-name" })],
  [/^(screens(?:\.(?:questions|install|card|answers|time))?)/, (m, c) => ({ field: at(c, m[1]), rule: "onboarding.screens" })],
  [/^no beat is played/, (_, c) => ({ field: at(c, "beats"), rule: "onboarding.host-empty" })],
  [/^([^\s:.]+)\.stops\.(\d+): (unknown host|host needs)/, (m, c) => ({ field: join(beatPath(c, m[1]), "stops", m[2], "host"), rule: "stop.host" })],
  [/^([^\s:.]+)\.consent: the consent keeps its hint/, (m, c) => ({ field: join(beatPath(c, m[1]), "steps", "consent", "hint"), rule: "beat.consent-hint" })],
  [/^([^\s:.]+)\.([^\s:]+): not in only/, (m, c) => ({ field: join(beatPath(c, m[1]), "steps", key(m[2])), rule: "beat.only" })],
  [/^([^\s:.]+)\.([^\s:]+): title, hint and lead need 0\.3/, (m, c) => ({ field: join(beatPath(c, m[1]), "steps", key(m[2])), rule: "onboarding.v3-field" })],
  [/^([^\s:.]+)\.([^\s:]+): (choices|inputs) needs 0\.3/, (m, c) => ({ field: join(beatPath(c, m[1]), "steps", key(m[2]), m[3]), rule: "onboarding.v3-field" })],
  [/^([^\s:.]+)\.([^\s:]+): (choices|inputs) must map/, (m, c) => ({ field: join(beatPath(c, m[1]), "steps", key(m[2]), m[3]), rule: m[3] === "choices" ? "beat.step-choice" : "beat.step-input" })],
  [/^([^\s:.]+)\.([^\s:]+): (choices|inputs)\.(\S+) (must give|label and hint|is not)/, (m, c) => ({ field: join(beatPath(c, m[1]), "steps", key(m[2]), m[3], key(m[4])), rule: m[3] === "choices" ? "beat.step-choice" : "beat.step-input" })],
  [/^([^\s:.]+)\.([^\s:]+): title must be a text/, (m, c) => ({ field: join(beatPath(c, m[1]), "steps", key(m[2]), "title"), rule: "beat.step-title" })],
  [/^([^\s:.]+)\.([^\s:]+): lead must be a text/, (m, c) => ({ field: join(beatPath(c, m[1]), "steps", key(m[2]), "lead"), rule: "beat.step-title" })],
  [/^([^\s:]+): only needs 0\.3/, (m, c) => ({ field: join(beatPath(c, m[1]), "only"), rule: "onboarding.v3-field" })],
  [/^([^\s:]+): only (is for|must|names)/, (m, c) => ({ field: join(beatPath(c, m[1]), "only"), rule: "beat.only" })],
  [/^([^\s:.]+)\.([^\s:]+): not a step of/, (m, c) => ({ field: join(beatPath(c, m[1]), "steps", key(m[2])), rule: "beat.step" })],
  [/^([^\s:]+): tick \S+ is not a step/, (m, c) => ({ field: join(beatPath(c, m[1]), "stops"), rule: "beat.tick" })],
  [/^([^\s:]+): (unknown host|host needs 0\.2|host \S+ contradicts)/, (m, c) => ({ field: join(beatPath(c, m[1]), "host"), rule: "beat.host" })],
  [/^([^\s:]+): \S+ is already played by/, (m, c) => ({ field: join(beatPath(c, m[1]), "quest"), rule: "beat.quest-twice" })],
  [/^([^\s:]+): \S+ cannot be played/, (m, c) => ({ field: join(beatPath(c, m[1]), "quest"), rule: "beat.quest-host" })],
  [/^([^\s:]+): tracks \S+, which cannot be played/, (m, c) => ({ field: join(beatPath(c, m[1]), "track"), rule: "beat.track-host" })],
  [/^([^\s:]+): a tour needs stops/, (m, c) => ({ field: join(beatPath(c, m[1]), "stops"), rule: "beat.tour-stops" })],
  [/^([^\s:]+): wait must be/, (m, c) => ({ field: join(beatPath(c, m[1]), "wait"), rule: "beat.wait" })],
];

const SHOT_FIELD: [RegExp, string][] = [[/unknown kind/, "kind"], [/dur must be/, "dur"], [/a line needs/, "text"], [/unknown effect/, "name"], [/pan to/, "to"], [/zoom/, "zoom"], [/reveal needs/, "entity"], [/a card needs/, "title"]];
const SCENE_FIELD: [RegExp, string][] = [[/title needed/, "title"], [/recap needed/, "recap"], [/video must be/, "video"], [/page must be/, "page"], [/shots must be/, "shots"], [/longer than/, "shots"], [/not an object/, ""]];
const pick = (table: [RegExp, string][], s: string) => table.find(([re]) => re.test(s))?.[1] ?? "";

/** Scenes: `scenes.<id>` in a cinematics file, `scene` in a chart's World extension (its single scene). */
function scenePath(c: Ctx, id: string) { return c.kind === "chart" ? at(c, "scene") : join(at(c, "scenes"), key(id)); }
const CINEMATICS_RULES: Rule[] = [
  [/^schema must be alta\.cinematics/, (_, c) => ({ field: at(c, "schema"), rule: "cinematics.schema" })],
  [/^scenes missing/, (_, c) => ({ field: at(c, "scenes"), rule: "cinematics.scenes" })],
  [/^scene id malformed: (.*)$/, (m, c) => ({ field: join(at(c, "scenes"), key(m[1])), rule: "scene.id" })],
  [/^scene (\S+) shot (\d+): (.*)$/, (m, c) => { const f = pick(SHOT_FIELD, m[3]); return { field: join(scenePath(c, m[1]), `shots[${m[2]}]`, f), rule: `shot.${f || "shape"}`, guide: GUIDES.cinematics }; }],
  [/^scene (\S+): (.*)$/, (m, c) => { const f = pick(SCENE_FIELD, m[2]); return { field: join(scenePath(c, m[1]), f), rule: m[2].startsWith("longer") ? "scene.length" : `scene.${f || "shape"}`, guide: GUIDES.cinematics }; }],
  [/^(trailer|quests\.\S+?|types\.\S+?|items\.\S+?): unknown scene/, (m, c) => ({ field: at(c, m[1]), rule: "cinematics.scene-ref" })],
  [/^quests\.(\S+): unknown quest/, (m, c) => ({ field: join(at(c, "quests"), key(m[1])), rule: "cinematics.quest-ref" })],
  [/^types\.(\S+): unknown quest type/, (m, c) => ({ field: at(c, `types.${m[1]}`), rule: "cinematics.type" })],
  [/^items\.(\S+): malformed item id/, (m, c) => ({ field: join(at(c, "items"), key(m[1])), rule: "cinematics.item-id" })],
];
const PACK_RULES: Rule[] = [
  [/^schema must be alta\.universe/, (_, c) => ({ field: at(c, "schema"), rule: "universe.schema" })],
  [/^pack larger than/, (_, c) => ({ field: c.base, rule: "universe.size" })],
  [/^(\S+): no address, markup or url\(\)/, (m, c) => ({ field: at(c, m[1].replace(/\.<key>$/, "")), rule: "universe.no-address" })],
  [/^manifest missing/, (_, c) => ({ field: at(c, "manifest"), rule: "universe.manifest" })],
  [/^"([^"]+)" is a neutral word/, (m, c) => ({ field: at(c, (c.doc?.manifest?.name ?? "").toLowerCase() === m[1] ? "manifest.name" : "manifest.distinctive"), rule: "universe.purity", guide: GUIDES.universe })],
  [/^manifest\.distinctive: at least 4/, (_, c) => ({ field: at(c, "manifest.distinctive"), rule: "universe.distinctive" })],
  [/^manifest\.fonts/, (_, c) => ({ field: at(c, "manifest.fonts"), rule: "universe.fonts" })],
  [/^id or name already used/, (_, c) => ({ field: at(c, "manifest.id"), rule: "universe.name-taken" })],
  [/^refused name: /, (_, c) => ({ field: c.base, rule: "universe.denylist" })],
  [/^skin malformed/, (_, c) => ({ field: at(c, "skin"), rule: "universe.skin" })],
  [/^copy\/(\w+)\.json missing/, (m, c) => ({ field: at(c, `copy.${m[1]}`), rule: "universe.copy" })],
  [/^renderer\.(\w+) missing/, (m, c) => ({ field: at(c, "render.ts"), rule: "universe.renderer" })],
  [/^(art(?:\.[\w-]+)*?)(?:\.(shape|size|fill|stroke|sides|glow|spin|wobble|layers|schema|style|colors|particles))?:? /, (m, c) => ({ field: at(c, m[2] ? `${m[1]}.${m[2]}` : m[1]), rule: m[2] ? `art.${m[2]}` : `art.${m[1].split(".")[1] ?? "schema"}` })],
  [/^((?:manifest|vocabulary|palette|copy)(?:\.[\w-]+)*)/, (m, c) => ({ field: at(c, m[1]), rule: `universe.${m[1].split(".")[0]}` })],
];

/** A universe pack's guide and scenes; what a chart carries for the game (its World extension): its universe pack, its
 *  quests and its scene, located inside with their own standard's rule when its tables know it. */
const nested: Locate = (kind, message, c, locate) => {
  const inPack = /^(onboarding|cinematics): (.*)$/s.exec(message);
  if (inPack && kind === "universe") return locate(inPack[1], inPack[2], { doc: c.doc?.[inPack[1]], base: at(c, inPack[1]), kind: inPack[1] });
  const inWorld = kind === "chart" ? /^extensions\["alta\.world"\]\.(universe|quests|scene): (.*) \(world\.(?:universe|quests|scene)\)$/s.exec(message) : null;
  if (!inWorld) return undefined;
  const [, piece, inner] = inWorld;
  if (piece === "universe") return locate("universe", inner, { doc: worldDoc(c)?.universe, base: at(c, `${WORLD_AT}.universe`), kind: "universe" });
  const sub: Ctx = piece === "quests" ? { doc: worldDoc(c)?.quests, base: at(c, `${WORLD_AT}.quests`), kind: "quests" } : { doc: worldDoc(c), base: at(c, WORLD_AT), kind: "chart" };
  for (const [re, f] of piece === "quests" ? QUEST_RULES : CINEMATICS_RULES) {
    const m = inner.match(re);
    if (m) { const hit = f(m, sub); if (hit.rule !== "core") return { ...hit, guide: hit.guide ?? (piece === "quests" ? GUIDES.game : GUIDES.cinematics) }; }
  }
  return undefined;
};

/** The SDK's own rules on the quests of a chart's World extension (step kinds and their rules). */
const afterChart: Locate = (kind, message, c) => {
  if (kind !== "chart") return undefined;
  for (const [re, f] of QUEST_RULES) {
    const m = message.match(re);
    if (m) { const hit: Hit = f(m, { doc: worldDoc(c)?.quests, base: at(c, `${WORLD_AT}.quests`), kind: "quests" }); return { ...hit, guide: hit.guide ?? GUIDES.game }; }
  }
  return undefined;
};

const COMMON: Rule[] = [
  [/^render\.ts missing/, (_, c) => ({ field: at(c, "render.ts"), rule: "universe.renderer" })],
  [/^no game given/, (_, c) => ({ field: c.base, rule: "env.game" })],
  [/^no charts given/, (_, c) => ({ field: c.base, rule: "env.charts" })],
  [/^neutral words not given/, (_, c) => ({ field: at(c, "manifest.distinctive"), rule: "env.neutral-words" })],
];

/** Registers Alta World's tables in explain(). */
export function registerWorldExplain(): void {
  registerExplain(SCOPE);
}
const SCOPE = {
  tables: { game: QUEST_RULES, quests: QUEST_RULES, onboarding: ONBOARDING_RULES, cinematics: CINEMATICS_RULES, universe: PACK_RULES, "universe-folder": PACK_RULES },
  guides: GUIDES, rulePages: { world: GUIDES.world }, locate: nested, after: afterChart, common: COMMON,
  owners: [(c: Ctx, uid: string) => { const path = questPath(c, uid); return path ? { path, owner: questOf(c, uid) } : undefined; }],
};
