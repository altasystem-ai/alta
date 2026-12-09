// Readable problems: each message of a core validator becomes the path of the field it is about (in the file), the
// rule it breaks (a short stable id) and the page of docs/standards that explains the rule. The core's messages stay
// the reference; this table only locates them. A message no rule knows still comes out, with the rule "core".

// The rules for humans (summary, fix, page) live in ./rules.ts.
export { RULES, ruleInfo, ruleUrl } from "./rules";
import { problemContext, type ProblemContext } from "./hints";
import { ruleUrl } from "./rules";

export interface Problem {
  level: "error" | "warning";
  /** The validator's message, as is. */
  message: string;
  /** Path of the field in the document, e.g. `branches[0].quests[2].reset` ("" for the whole file). */
  field: string;
  /** Short stable id of the rule, e.g. `quest.daily-reset`. "core" when the message is not in the table. */
  rule: string;
  /** The specification that states the rule, in the repository (docs/standards/…); for a person, see `docs`. */
  guide: string;
  /** The rule's section on the errors page of the docs (what `alta lint` prints under `docs:`). */
  docs?: string;
  /** When the document is made of several files (a pack folder): the file the field is in. */
  file?: string;
  /** This case in the author's terms: the validator's words, the quest and step, a hint read from the file. */
  context?: ProblemContext;
}

const GUIDES: Record<string, string> = {
  game: "docs/standards/alta-game-0.3.md", quests: "docs/standards/alta-game-0.3.md", onboarding: "docs/standards/alta-onboarding-0.3.md",
  cinematics: "docs/standards/alta-cinematics-0.1.md", universe: "docs/standards/alta-universe-0.1.md", "universe-folder": "docs/standards/alta-universe-0.1.md",
  chart: "docs/standards/alta-chart-0.1.md", catalog: "docs/standards/alta-chart-0.1.md", license: "docs/standards/alta-chart-0.1.md",
  index: "docs/standards/alta-index-0.1.md", repos: "docs/standards/alta-index-0.1.md", system: "docs/standards/alta-system-1.md",
  flow: "docs/standards/alta-flow-0.1.md", platform: "docs/standards/platform.md", resources: "docs/standards/resources.md", missions: "docs/standards/missions.md", unknown: "docs/standards/README.md",
  signin: "docs/standards/runs-routes-checks.md", runs: "docs/standards/runs-routes-checks.md",
  world: "docs/standards/alta-world-extension-0.1.md",
};
/** Where Alta World's extension sits in a chart, and its document. */
const WORLD_AT = 'extensions["alta.world"]';
const worldDoc = (c: Ctx): Doc => c.doc?.extensions?.["alta.world"];

type Doc = any;
interface Ctx { doc: Doc; base: string; kind: string }
interface Hit { field: string; rule: string; guide?: string }
type Rule = [RegExp, (m: RegExpMatchArray, c: Ctx) => Hit];

const join = (...parts: (string | undefined)[]): string =>
  parts.filter((x): x is string => !!x).reduce<string>((a, b) => (!a ? b : b.startsWith("[") ? a + b : `${a}.${b}`), "");
const key = (k: string) => (/^[A-Za-z_$][\w$-]*$/.test(k) ? k : `["${k}"]`);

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
function stepPath(c: Ctx, uid: string, sid: string): string {
  const qp = questPath(c, uid);
  const steps = questOf(c, uid)?.steps;
  const k = Array.isArray(steps) ? steps.findIndex((s: Doc) => s?.id === sid) : -1;
  return qp ? join(qp, k >= 0 ? `steps[${k}]` : "steps") : join(c.base, `${uid}/${sid}`);
}
/** Path of an input of a step, by its id. */
function inputPath(c: Ctx, uid: string, sid: string, iid: string): string {
  const step = (questOf(c, uid)?.steps ?? []).find?.((s: Doc) => s?.id === sid);
  const k = Array.isArray(step?.inputs) ? step.inputs.findIndex((i: Doc) => String(i?.id) === iid) : -1;
  return join(stepPath(c, uid, sid), k >= 0 ? `inputs[${k}]` : "inputs");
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
const at = (c: Ctx, f: string) => join(c.base, f);

// ---------------------------------------------------------------- rules, most specific first

const SUPPORT = /^(support(?:\.[\w-]+)*)(?::|\s)/;
const supportRule = (field: string, m: string) => ({ field, rule: /hosted/.test(m) ? "support.hosted" : /platforms/.test(m) ? "support.platforms" : /needs/.test(m) ? "support.needs" : /notes/.test(m) ? "support.notes" : "support", guide: GUIDES.platform });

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
  // Steps: "<uid>/<step>: …" and "<uid>/<step>.cmd: missing linux".
  [/^([^\s/:]+)\/([^\s:.]+)\.(cmd|open|run): (.*)$/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), m[3]), rule: "step.per-os", guide: GUIDES.platform })],
  [/^([^\s/:]+)\/([^\s:]+): step id malformed/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "id"), rule: "step.id" })],
  [/^([^\s/:]+)\/([^\s:]+): kind (?:malformed|unknown)/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "kind"), rule: "step.kind" })],
  [/^([^\s/:]+)\/([^\s:]+): a mission step needs mission\.brief/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "mission.brief"), rule: "step.mission-brief" })],
  [/^([^\s/:]+)\/([^\s:]+): mission only on a mission step/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "mission"), rule: "step.mission-kind" })],
  [/^([^\s/:]+)\/([^\s:]+): mission\.agent/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "mission.agent"), rule: "mission.agent", guide: GUIDES.missions })],
  [/^([^\s/:]+)\/([^\s:]+): mission\.brief/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "mission.brief"), rule: "mission.text", guide: GUIDES.missions })],
  [/^([^\s/:]+)\/([^\s:]+): unknown host/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "host"), rule: "step.host", guide: GUIDES.platform })],
  [/^([^\s/:]+)\/([^\s:]+): host needs alta\.game\/0\.2/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "host"), rule: "game.v2-field" })],
  [/^([^\s/:]+)\/([^\s:]+): choice \S+: off/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "choices"), rule: "choice.off", guide: GUIDES.platform })],
  [/^([^\s/:]+)\/([^\s:]+): choice \S+: resources\.(field|cpu|memory|disk|gpu|arch)/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "choices"), rule: `resources.${m[3]}`, guide: GUIDES.resources })],
  [/^([^\s/:]+)\/([^\s:]+): resources\.(field|cpu|memory|disk|gpu|arch)/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "resources"), rule: `resources.${m[3]}`, guide: GUIDES.resources })],
  [/^([^\s/:]+)\/([^\s:]+): choice \S+: unknown host/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "choices"), rule: "choice.host", guide: GUIDES.platform })],
  [/^([^\s/:]+)\/([^\s:]+): choice \S+: recommended/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "choices"), rule: "choice.recommended" })],
  [/^([^\s/:]+)\/([^\s:]+): no choice can be picked/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "choices"), rule: "choice.none-on-host", guide: GUIDES.platform })],
  [/^([^\s/:]+)\/([^\s:]+): unknown os/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "os"), rule: "step.os", guide: GUIDES.platform })],
  [/^([^\s/:]+)\/([^\s:]+): (unknown check type|a check needs a type)/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "check.type"), rule: "check.type" })],
  [/^([^\s/:]+)\/([^\s:]+): entity check/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "check"), rule: "check.entity" })],
  [/^([^\s/:]+)\/([^\s:]+): world check/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "check.kind"), rule: "check.world" })],
  [/^([^\s/:]+)\/([^\s:]+): signin check/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "check.tool"), rule: "check.signin", guide: GUIDES.signin })],
  [/^([^\s/:]+)\/([^\s:]+): signin\.cli (tool|flow|hosts|token|proof)\b/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), m[3] === "proof" ? "check" : `run.args.${m[3]}`), rule: `signin.${m[3]}`, guide: GUIDES.signin })],
  [/^([^\s/:]+)\/([^\s:]+): model check/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "check.mind"), rule: "check.model", guide: GUIDES.signin })],
  [/^([^\s/:]+)\/([^\s:]+): seen check/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "check.key"), rule: "check.seen" })],
  [/^([^\s/:]+)\/([^\s:]+): (bin|permission|channel|account|backup|host|part|chart|transcription|alert|embeddings|all) check/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "check"), rule: `check.${m[3]}`, guide: GUIDES.runs })],
  [/^([^\s/:]+)\/([^\s:]+): saves values\.<id> is only/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "saves"), rule: "step.saves" })],
  [/^([^\s/:]+)\/([^\s:]+): selector is only/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "selector"), rule: "step.selector" })],
  // alta.game/0.3: inputs, references, human, provenBy.
  [/^([^\s/:]+)\/([^\s:]+): (inputs|human|provenBy|cta|lead|a reference in run\.args) needs alta\.game\/0\.3/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), m[3].startsWith("a ref") ? "run.args" : m[3]), rule: "game.v3-field" })],
  [/^([^\s/:]+)\/([^\s:]+): a manual step says why/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "human"), rule: "step.manual-reason" })],
  [/^([^\s/:]+)\/([^\s:]+): human must be/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "human"), rule: "step.human" })],
  [/^([^\s/:]+)\/([^\s:]+): provenBy/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "provenBy"), rule: "step.proven-by" })],
  [/^([^\s/:]+)\/([^\s:]+): (cta|lead) /, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), m[3]), rule: "step.words" })],
  [/^([^\s/:]+)\/([^\s:]+): a manual step only runs a helper/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "run.do"), rule: "step.run-card", guide: GUIDES.runs })],
  [/^([^\s/:]+)\/([^\s:]+): (inputs must be a list|inputs need a run)/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "inputs"), rule: "step.inputs" })],
  [/^([^\s/:]+)\/([^\s:]+): input (\S+): get(\.url|\.how)? /, (m, c) => ({ field: join(inputPath(c, m[1], m[2], m[3]), "get" + (m[4] ?? "")), rule: "step.input-get" })],
  [/^([^\s/:]+)\/([^\s:]+): input (\S+): not(\.values|\.why)? /, (m, c) => ({ field: join(inputPath(c, m[1], m[2], m[3]), "not" + (m[4] ?? "")), rule: "step.input-not" })],
  [/^([^\s/:]+)\/([^\s:]+): input (\S+): a secret has no/, (m, c) => ({ field: inputPath(c, m[1], m[2], m[3]), rule: "step.input-secret" })],
  [/^([^\s/:]+)\/([^\s:]+): input (\S+): (id malformed|id repeated|label needs)/, (m, c) => ({ field: inputPath(c, m[1], m[2], m[3]), rule: "step.inputs" })],
  [/^([^\s/:]+)\/([^\s:]+): input (\S+): (from|saves) must be/, (m, c) => ({ field: join(inputPath(c, m[1], m[2], m[3]), m[4]), rule: "step.input-ref" })],
  [/^([^\s/:]+)\/([^\s:]+): input (\S+) is not used/, (m, c) => ({ field: inputPath(c, m[1], m[2], m[3]), rule: "step.input-ref" })],
  [/^([^\s/:]+)\/([^\s:]+): input (\S+): /, (m, c) => ({ field: inputPath(c, m[1], m[2], m[3]), rule: "step.input-kind" })],
  [/^([^\s/:]+)\/([^\s:]+): run\.args\.(\S+): (a secret|an? secret)/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "run.args", key(m[3])), rule: "step.input-secret" })],
  [/^([^\s/:]+)\/([^\s:]+): run\.args\.(\S+): input \S+ \(\w+\) does not fit/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "run.args", key(m[3])), rule: "step.input-kind" })],
  [/^([^\s/:]+)\/([^\s:]+): run\.args\.(\S+): /, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "run.args", key(m[3])), rule: "step.input-ref" })],
  [/^([^\s/:]+)\/([^\s:]+): run\.args of \S+: (\S+) (looks like a secret|is a secret)/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "run.args", key(m[3])), rule: "step.input-secret" })],
  [/^([^\s/:]+)\/([^\s:]+): run\.args of signin\.cli: (tool|flow) /, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "run.args", m[3]), rule: `signin.${m[3]}`, guide: GUIDES.signin })],
  [/^([^\s/:]+)\/([^\s:]+): run\.args of/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "run.args"), rule: "step.run-args", guide: "docs/standards/runs-routes-checks.md" })],
  [/^([^\s/:]+)\/([^\s:]+): open must be/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "open"), rule: "step.open-https" })],
  [/^([^\s/:]+)\/([^\s:]+): run\.do/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "run.do"), rule: "step.run-executor", guide: "docs/standards/runs-routes-checks.md" })],
  [/^([^\s/:]+)\/([^\s:]+): executor \S+ does not run on (\w+)/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), `run.${m[3]}`), rule: "step.run-os", guide: GUIDES.platform })],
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


const CATALOG_RULES: Rule[] = [
  [/^schema must be alta\.catalog/, (_, c) => ({ field: at(c, "schema"), rule: "catalog.schema" })],
  [/^generatedAt/, (_, c) => ({ field: at(c, "generatedAt"), rule: "catalog.date" })],
  [/^charts missing/, (_, c) => ({ field: at(c, "charts"), rule: "catalog.charts" })],
  [/^a remote catalog must be signed/, (_, c) => ({ field: at(c, "signature"), rule: "catalog.signature" })],
  [/^chart (\S+): (.*)$/, (m, c) => {
    const i = Array.isArray(c.doc?.charts) ? c.doc.charts.findIndex((e: Doc) => String(e?.id) === m[1]) : -1;
    const f = /^source[.:]|pinned source/.test(m[2]) ? "source" : /id malformed|listed twice/.test(m[2]) ? "id" : /version/.test(m[2]) ? "version" : /kind/.test(m[2]) ? "kind" : /sha256/.test(m[2]) ? "sha256"
      : /path/.test(m[2]) ? "path" : /amount|price/.test(m[2]) ? (/amount and a currency|no amount/.test(m[2]) ? "amount" : "price") : /default/.test(m[2]) ? "default" : "";
    return { field: at(c, join(i >= 0 ? `charts[${i}]` : "charts", f)), rule: `catalog.entry-${f || "shape"}` };
  }],
];
const LICENSE_RULES: Rule[] = [
  [/^schema must be alta\.license/, (_, c) => ({ field: at(c, "schema"), rule: "license.schema" })],
  [/^(chart|version|holder|issuedAt|signature) /, (m, c) => ({ field: at(c, m[1]), rule: `license.${m[1]}` })],
  [/^the right is for another (chart|major version)/, (m, c) => ({ field: at(c, m[1] === "chart" ? "chart" : "version"), rule: "license.match" })],
];
/** The rule of a problem about one version of an index entry, from the words of checkIndex (core/charts/index-format.ts). */
const indexVersionRule = (msg: string): [string, string] => {
  const f = /^(\w+)/.exec(msg)?.[1] ?? "";
  if (/^(archive)/.test(msg)) return ["index.archive", "archive"];
  if (/^source/.test(msg)) return ["index.source", "source"];
  if (/^digest/.test(msg)) return ["index.digest", "digest"];
  if (/^(price|pricing)|paid/.test(msg)) return ["index.price", /^pricing|has its pricing/.test(msg) ? "pricing" : "price"];
  if (/^locality/.test(msg)) return ["index.locality", f];
  if (/service/.test(msg)) return ["index.services", "services"];
  if (/^risk/.test(msg)) return ["index.risk", "risk"];
  if (/^audit/.test(msg)) return ["index.audit", "audit"];
  if (/attestation/.test(msg)) return ["index.attestations", "attestations"];
  if (/^withdrawn/.test(msg)) return ["index.withdrawn", "withdrawn"];
  if (/^(version|listed twice|versions must be newest|created|changes|a version after the first)/.test(msg)) return ["index.version", /^created/.test(msg) ? "created" : /changes/.test(msg) ? "changes" : "version"];
  return ["index.version-shape", /^(license|capabilities|support)/.test(msg) ? f : ""];
};
const INDEX_RULES: Rule[] = [
  [/^schema must be alta\.index/, (_, c) => ({ field: at(c, "schema"), rule: "index.schema" })],
  [/^generatedAt/, (_, c) => ({ field: at(c, "generatedAt"), rule: "index.date" })],
  [/^repo(?:\.(\w+))? /, (m, c) => ({ field: at(c, m[1] ? `repo.${m[1]}` : "repo"), rule: "index.repo" })],
  [/^publishers missing/, (_, c) => ({ field: at(c, "publishers"), rule: "index.publisher" })],
  [/^publisher (\S+): (.*)$/, (m, c) => ({ field: at(c, join("publishers", key(m[1]), /key/.test(m[2]) ? "keys" : /^(name|url|tier)/.exec(m[2])?.[1])), rule: /key/.test(m[2]) ? "index.publisher-key" : "index.publisher" })],
  [/^charts missing/, (_, c) => ({ field: at(c, "charts"), rule: "index.charts" })],
  [/^chart ([^\s@]+)@(\S+): (.*)$/s, (m, c) => {
    const versions = c.doc?.charts?.[m[1]]?.versions;
    const i = Array.isArray(versions) ? versions.findIndex((v: Doc) => String(v?.version) === m[2]) : -1;
    const [rule, f] = indexVersionRule(m[3]);
    return { field: at(c, join("charts", key(m[1]), i >= 0 ? `versions[${i}]` : "versions", f)), rule };
  }],
  [/^chart (\S+): (.*)$/s, (m, c) => ({ field: at(c, join("charts", key(m[1]), /^versions/.test(m[2]) ? "versions" : /^publisher/.test(m[2]) ? "publisher" : undefined)), rule: /^publisher/.test(m[2]) ? "index.chart-publisher" : "index.chart" })],
];
const REPOS_RULES: Rule[] = [
  [/^schema must be alta\.repos/, (_, c) => ({ field: at(c, "schema"), rule: "repos.schema" })],
  [/^repos missing/, (_, c) => ({ field: at(c, "repos"), rule: "repos.list" })],
  [/^repo (\S*): (.*)$/s, (m, c) => {
    const i = Array.isArray(c.doc?.repos) ? c.doc.repos.findIndex((r: Doc) => String(r?.name) === m[1]) : -1;
    const f = /^key/.test(m[2]) ? "key" : /address/.test(m[2]) ? "url" : /^added/.test(m[2]) ? "added" : /^unsigned/.test(m[2]) ? "unsigned" : /unknown key/.test(m[2]) ? "" : "name";
    return { field: at(c, join("repos", i >= 0 ? `[${i}]` : undefined, f || undefined)), rule: f === "key" ? "repos.key" : f === "url" ? "repos.url" : "repos.entry" };
  }],
];
/** A chart's problems end with their rule: "<field>: <message> (<rule>)" (core/charts/chart.ts). */
const CHART_RULES: Rule[] = [
  [/^(\S*): .* \(((?:chart|repair|service|support|resources|signin|choice|check|grants|condition|external|world)\.[a-z0-9-]+)\)$/s, (m, c) => ({
    field: m[1] === "chart" ? c.base : at(c, m[1]), rule: m[2],
    guide: m[2].startsWith("support.") ? GUIDES.platform : m[2].startsWith("resources.") ? GUIDES.resources : m[2].startsWith("signin.") ? GUIDES.signin : m[2].startsWith("world.") ? GUIDES.world : GUIDES.chart,
  })],
];
/** A state document's problems end with their rule: "<field>: <message> (system.<rule>)", "document" for the whole (core/system/document.ts). */
const SYSTEM_RULES: Rule[] = [
  [/^(\S*): .* \((system\.[a-z0-9-]+)\)$/s, (m, c) => ({ field: m[1] === "document" ? c.base : at(c, m[1]), rule: m[2] })],
];
const COMMON_RULES: Rule[] = [
  [/^not found: /, (_, c) => ({ field: c.base, rule: "file.found" })],
  [/^not JSON: /, (_, c) => ({ field: c.base, rule: "file.json" })],
  [/^not readable as /, (_, c) => ({ field: c.base, rule: "file.shape" })],
  [/^render\.ts missing/, (_, c) => ({ field: at(c, "render.ts"), rule: "universe.renderer" })],
  [/^not an object/, (_, c) => ({ field: c.base, rule: "file.object" })],
  [/^schema: (unknown schema|no schema field)/, (_, c) => ({ field: at(c, "schema"), rule: "file.schema" })],
  [/^no game given/, (_, c) => ({ field: c.base, rule: "env.game" })],
  [/^no charts given/, (_, c) => ({ field: c.base, rule: "env.charts" })],
  [/^no folder given/, (_, c) => ({ field: c.base, rule: "env.chart-folder" })],
  [/^neutral words not given/, (_, c) => ({ field: at(c, "manifest.distinctive"), rule: "env.neutral-words" })],
  [SUPPORT, (m, c) => supportRule(at(c, m[1]), m[0])],
];

// alta.flow/0.1: every message of core/flows/flow.ts ends with its rule id in brackets; the field is the path the
// message starts with (`steps.<id>…` is located at that step's index).
function flowField(message: string, c: Ctx): string {
  const m = /^(steps|inputs|services)\.([a-z0-9-]+)(\.[A-Za-z$][\w$-]*)?/.exec(message);
  if (!m) return /^(\w+)(?::| must| is| unknown)/.exec(message)?.[1] ?? c.base;
  if (m[1] === "inputs") return join(c.base, `inputs.${m[2]}${m[3] ?? ""}`);
  const list = Array.isArray(c.doc?.[m[1]]) ? c.doc[m[1]] : [];
  const i = list.findIndex((x: Doc) => x?.id === m[2]);
  return join(c.base, i >= 0 ? `${m[1]}[${i}]${m[3] ?? ""}` : m[1]);
}
const FLOW_RULES: Rule[] = [[/\((flow\.[a-z-]+)\)$/, (m, c) => ({ field: flowField(m.input ?? "", c), rule: m[1] })]];

const TABLES: Record<string, Rule[]> = {
  game: QUEST_RULES, quests: QUEST_RULES, onboarding: ONBOARDING_RULES, cinematics: CINEMATICS_RULES, universe: PACK_RULES, "universe-folder": PACK_RULES,
  chart: CHART_RULES, catalog: CATALOG_RULES, license: LICENSE_RULES, index: INDEX_RULES, repos: REPOS_RULES, system: SYSTEM_RULES, flow: FLOW_RULES, unknown: [],
};

function locate(kind: string, message: string, c: Ctx): Hit & { guide: string } {
  // Nested documents: the guide and scenes of a universe pack.
  const nested = /^(onboarding|cinematics): (.*)$/s.exec(message);
  if (nested && kind === "universe") return locate(nested[1], nested[2], { doc: c.doc?.[nested[1]], base: at(c, nested[1]), kind: nested[1] });
  // What a chart carries for the game (its World extension): its universe pack, its quests and its scene, located inside
  // with their own standard's rule when its tables know it.
  const inWorld = kind === "chart" ? /^extensions\["alta\.world"\]\.(universe|quests|scene): (.*) \(world\.(?:universe|quests|scene)\)$/s.exec(message) : null;
  if (inWorld) {
    const [, piece, inner] = inWorld;
    if (piece === "universe") return locate("universe", inner, { doc: worldDoc(c)?.universe, base: at(c, `${WORLD_AT}.universe`), kind: "universe" });
    const sub: Ctx = piece === "quests" ? { doc: worldDoc(c)?.quests, base: at(c, `${WORLD_AT}.quests`), kind: "quests" } : { doc: worldDoc(c), base: at(c, WORLD_AT), kind: "chart" };
    for (const [re, f] of piece === "quests" ? QUEST_RULES : CINEMATICS_RULES) {
      const m = inner.match(re);
      if (m) { const hit = f(m, sub); if (hit.rule !== "core") return { ...hit, guide: hit.guide ?? (piece === "quests" ? GUIDES.game : GUIDES.cinematics) }; }
    }
  }
  const tables = [...(TABLES[kind] ?? [])];
  for (const [re, f] of tables) {
    const m = message.match(re);
    if (!m) continue;
    const hit = f(m, c);
    return { ...hit, guide: hit.guide ?? GUIDES[kind] ?? GUIDES.unknown };
  }
  // The SDK's own rules on the quests of a chart's World extension (step kinds, mission briefs).
  if (kind === "chart") {
    for (const [re, f] of QUEST_RULES) {
      const m = message.match(re);
      if (m) { const hit = f(m, { doc: worldDoc(c)?.quests, base: at(c, `${WORLD_AT}.quests`), kind: "quests" }); return { ...hit, guide: hit.guide ?? GUIDES.game }; }
    }
  }
  for (const [re, f] of COMMON_RULES) {
    const m = message.match(re);
    if (m) { const hit = f(m, c); return { ...hit, guide: hit.guide ?? GUIDES[kind] ?? GUIDES.unknown }; }
  }
  const subject = /^([^\s:]+): /.exec(message)?.[1];
  return { field: subject ? at(c, subject) : c.base, rule: "core", guide: GUIDES[kind] ?? GUIDES.unknown };
}

/** Explains the messages of a validator for a document of this kind. */
export function explain(kind: string, messages: string[], doc: unknown, level: Problem["level"] = "error"): Problem[] {
  return messages.map(message => {
    const hit = locate(kind, message, { doc, base: "", kind });
    const p: Problem = { level, message, ...hit, docs: ruleUrl(hit.rule) };
    const c = problemContext(p, doc);
    return Object.keys(c).length ? { ...p, context: c } : p;
  });
}

/** One line for a terminal: `file › field: message [rule] (see <the rule on the errors page>)`. */
export function formatProblem(p: Problem, file?: string): string {
  // The core's message often starts with the field already ("undo: …", "art.avatar.size 8 to 120"): said once.
  const field = p.field && !p.message.startsWith(p.field) ? p.field : "";
  const where = [file, p.file, field].filter(Boolean).join(" › ");
  return `${p.level === "warning" ? "warning" : "error"}: ${where ? `${where}: ` : ""}${p.message} [${p.rule}] (see ${ruleUrl(p.rule)})`;
}
