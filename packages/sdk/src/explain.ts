// Readable problems: each message of a core validator becomes the path of the field it is about (in the file), the
// rule it breaks (a short stable id) and the page of docs/standards that explains the rule. The core's messages stay
// the reference; this table only locates them. A message no rule knows still comes out, with the rule "core".
//
// This file knows the protocol's documents (a chart, a catalog, an index, a state document, a flow, steps on their
// own). An app teaches it its own (`registerExplain`): the World app's are in world/explain.ts.

// The rules for humans (summary, fix, page) live in ./rules.ts.
export { RULES, ruleInfo, ruleUrl } from "./rules";
import { problemContext, type ProblemContext } from "./hints";
import { ruleUrl } from "./rules";

export interface Problem {
  level: "error" | "warning";
  /** The validator's message, as is. */
  message: string;
  /** Path of the field in the document, e.g. `parts[2].proof` ("" for the whole file). */
  field: string;
  /** Short stable id of the rule, e.g. `chart.part-proof`. "core" when the message is not in the table. */
  rule: string;
  /** The specification that states the rule, in the repository (docs/standards/…); for a person, see `docs`. */
  guide: string;
  /** The rule's section on the errors page of the docs (what `alta lint` prints under `docs:`). */
  docs?: string;
  /** When the document is made of several files: the file the field is in. */
  file?: string;
  /** This case in the author's terms: the validator's words, the step it is about, a hint read from the file. */
  context?: ProblemContext;
}

/** The specification of each kind of document, and of a few topics. An app adds its kinds' (`registerExplain`). */
export const GUIDES: Record<string, string> = {
  chart: "docs/standards/alta-chart-0.2.md", catalog: "docs/standards/alta-chart-extensions-0.2.md", license: "docs/standards/alta-chart-extensions-0.2.md",
  index: "docs/standards/alta-index-0.1.md", repos: "docs/standards/alta-index-0.1.md", system: "docs/standards/alta-system-1.md",
  spaces: "docs/standards/alta-spaces-0.1.md",
  flow: "docs/standards/alta-flow-0.1.md", decisions: "docs/standards/alta-decisions-0.1.md", agreements: "docs/standards/alta-decisions-0.1.md", thread: "docs/standards/alta-thread-0.1.md", dashboard: "docs/standards/alta-dashboard-0.1.md", memory: "docs/standards/alta-memory-0.1.md", app: "docs/standards/alta-app-0.1.md", profile: "docs/standards/alta-knowledge-0.1.md", document: "docs/standards/alta-knowledge-0.1.md", platform: "docs/standards/platform.md", resources: "docs/standards/resources.md", unknown: "docs/standards/README.md",
  signin: "docs/standards/runs-routes-checks.md", runs: "docs/standards/runs-routes-checks.md", steps: "docs/standards/runs-routes-checks.md",
};
/** The page of the rules of Alta OS's extension of a chart (`os.*`, core/os/extension.ts). */
const OS_GUIDE = "docs/standards/alta-os-extension-0.1.md";
/** The page of the rules of an app's extension of a chart, by the prefix of their ids (`registerExplain({ guides })`). */
const RULE_GUIDES = new Map<string, string>();

export type Doc = any;
export interface Ctx { doc: Doc; base: string; kind: string }
export interface Hit { field: string; rule: string; guide?: string }
export type Rule = [RegExp, (m: RegExpMatchArray, c: Ctx) => Hit];

export const join = (...parts: (string | undefined)[]): string =>
  parts.filter((x): x is string => !!x).reduce<string>((a, b) => (!a ? b : b.startsWith("[") ? a + b : `${a}.${b}`), "");
export const key = (k: string) => (/^[A-Za-z_$][\w$-]*$/.test(k) ? k : `["${k}"]`);
export const at = (c: Ctx, f: string) => join(c.base, f);

/** What holds steps in a document: its path and the object (a step file has them at the top, `{ steps }`). */
export interface StepOwner { path: string; owner: Doc }
/** How an app finds the owner of steps by its id (the unit of an app that holds them, by its uid): `registerExplain({ owners })`. */
const OWNERS: ((c: Ctx, id: string) => StepOwner | undefined)[] = [];
function ownerOf(c: Ctx, id: string): StepOwner | undefined {
  for (const f of OWNERS) { const o = f(c, id); if (o) return o; }
  return Array.isArray(c.doc?.steps) ? { path: c.base, owner: c.doc } : undefined;
}
/** Path of a step by the id of what holds it and its own id. */
export function stepPath(c: Ctx, owner: string, sid: string): string {
  const o = ownerOf(c, owner);
  const steps = o?.owner?.steps;
  const k = Array.isArray(steps) ? steps.findIndex((s: Doc) => s?.id === sid) : -1;
  return o ? join(o.path, k >= 0 ? `steps[${k}]` : "steps") : join(c.base, `${owner}/${sid}`);
}
/** Path of an input of a step, by its id. */
export function inputPath(c: Ctx, owner: string, sid: string, iid: string): string {
  const step = (ownerOf(c, owner)?.owner?.steps ?? []).find?.((s: Doc) => s?.id === sid);
  const k = Array.isArray(step?.inputs) ? step.inputs.findIndex((i: Doc) => String(i?.id) === iid) : -1;
  return join(stepPath(c, owner, sid), k >= 0 ? `inputs[${k}]` : "inputs");
}

// ---------------------------------------------------------------- rules, most specific first

const SUPPORT = /^(support(?:\.[\w-]+)*)(?::|\s)/;
export const supportRule = (field: string, m: string) => ({ field, rule: /hosted/.test(m) ? "support.hosted" : /platforms/.test(m) ? "support.platforms" : /needs/.test(m) ? "support.needs" : /notes/.test(m) ? "support.notes" : "support", guide: GUIDES.platform });

/** The steps of core/steps/step.ts, wherever they are: "<owner>/<step>: …" and "<owner>/<step>.cmd: missing linux". */
export const STEP_RULES: Rule[] = [
  [/^([^\s/:]+)\/([^\s:.]+)\.(cmd|open|run): (.*)$/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), m[3]), rule: "step.per-os", guide: GUIDES.platform })],
  [/^([^\s/:]+)\/([^\s:]+): step id malformed/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "id"), rule: "step.id" })],
  [/^([^\s/:]+)\/([^\s:]+): kind (?:malformed|unknown)/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "kind"), rule: "step.kind" })],
  [/^([^\s/:]+)\/([^\s:]+): unknown host/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "host"), rule: "step.host", guide: GUIDES.platform })],
  [/^([^\s/:]+)\/([^\s:]+): choice \S+: off/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "choices"), rule: "choice.off", guide: GUIDES.platform })],
  [/^([^\s/:]+)\/([^\s:]+): choice \S+: resources\.(field|cpu|memory|disk|gpu|arch)/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "choices"), rule: `resources.${m[3]}`, guide: GUIDES.resources })],
  [/^([^\s/:]+)\/([^\s:]+): resources\.(field|cpu|memory|disk|gpu|arch)/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "resources"), rule: `resources.${m[3]}`, guide: GUIDES.resources })],
  [/^([^\s/:]+)\/([^\s:]+): choice \S+: unknown host/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "choices"), rule: "choice.host", guide: GUIDES.platform })],
  [/^([^\s/:]+)\/([^\s:]+): choice \S+: (soon|icon) /, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "choices"), rule: `choice.${m[3]}` })],
  [/^([^\s/:]+)\/([^\s:]+): choice \S+: recommended/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "choices"), rule: "choice.recommended" })],
  [/^([^\s/:]+)\/([^\s:]+): no choice can be picked/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "choices"), rule: "choice.none-on-host", guide: GUIDES.platform })],
  [/^([^\s/:]+)\/([^\s:]+): unknown os/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "os"), rule: "step.os", guide: GUIDES.platform })],
  [/^([^\s/:]+)\/([^\s:]+): (unknown check type|a check needs a type)/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "check.type"), rule: "check.type" })],
  [/^([^\s/:]+)\/([^\s:]+): signin check/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "check.tool"), rule: "check.signin", guide: GUIDES.signin })],
  [/^([^\s/:]+)\/([^\s:]+): signin\.cli (tool|flow|hosts|token|proof)\b/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), m[3] === "proof" ? "check" : `run.args.${m[3]}`), rule: `signin.${m[3]}`, guide: GUIDES.signin })],
  [/^([^\s/:]+)\/([^\s:]+): model check/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "check.mind"), rule: "check.model", guide: GUIDES.signin })],
  [/^([^\s/:]+)\/([^\s:]+): (bin|permission|channel|account|backup|host|part|chart|transcription|alert|embeddings|memory|rerank|flow-secret|database|all) check/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "check"), rule: `check.${m[3]}`, guide: GUIDES.runs })],
  [/^([^\s/:]+)\/([^\s:]+): saves values\.<id> is only/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "saves"), rule: "step.saves" })],
  [/^([^\s/:]+)\/([^\s:]+): selector is only/, (m, c) => ({ field: join(stepPath(c, m[1], m[2]), "selector"), rule: "step.selector" })],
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
  if (/^plugin/.test(msg)) return ["index.plugin", "plugin"];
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
/** A chart's problems end with their rule: "<field>: <message> (<rule>)" (core/charts/chart.ts); the rules of an app's
 *  extension too (their prefix is the app's, its page is the one `registerExplain({ guides })` gives). */
const CHART_RULES: Rule[] = [
  [/^(\S*): .* \(([a-z]+\.[a-z0-9-]+)\)$/s, (m, c) => ({
    field: m[1] === "chart" ? c.base : at(c, m[1]), rule: m[2],
    guide: m[2].startsWith("support.") ? GUIDES.platform : m[2].startsWith("resources.") ? GUIDES.resources : m[2].startsWith("signin.") ? GUIDES.signin : m[2].startsWith("os.") ? OS_GUIDE : RULE_GUIDES.get(m[2].split(".")[0]) ?? GUIDES.chart,
  })],
];
/** A state document's problems end with their rule: "<field>: <message> (system.<rule>)", "document" for the whole (core/system/document.ts). */
const SYSTEM_RULES: Rule[] = [
  [/^(\S*): .* \((system\.[a-z0-9-]+)\)$/s, (m, c) => ({ field: m[1] === "document" ? c.base : at(c, m[1]), rule: m[2] })],
];
/** A spaces file's problems end with their rule: "<field>: <message> (spaces.<rule>)", "spaces" for the whole (core/spaces/spaces.ts). */
const SPACES_RULES: Rule[] = [
  [/^(\S*): .* \((spaces\.[a-z0-9-]+)\)$/s, (m, c) => ({ field: m[1] === "document" ? c.base : at(c, m[1]), rule: m[2] })],
];
/** The queue's and the agreements' problems end with their rule, like a state document's (core/decisions/). */
const DECISIONS_RULES: Rule[] = [
  [/^(\S*): .* \(((?:decisions|agreements)\.[a-z0-9-]+)\)$/s, (m, c) => ({ field: m[1] === "document" ? c.base : at(c, m[1]), rule: m[2] })],
];
/** A thread file's problems end with their rule: "<field>: <message> (thread.<rule>)", "thread" for the whole (core/threads/thread.ts). */
const THREAD_RULES: Rule[] = [
  [/^(\S*): .* \((thread\.[a-z0-9-]+)\)$/s, (m, c) => ({ field: m[1] === "thread" ? c.base : at(c, m[1]), rule: m[2] })],
];
/** A memory: "<field>: <message> (memory.<rule>)", "memory" for the whole (core/memory/memory.ts). */
const MEMORY_RULES: Rule[] = [
  [/^(\S*): .* \((memory\.[a-z0-9-]+)\)$/s, (m, c) => ({ field: m[1] === "memory" ? c.base : at(c, m[1]), rule: m[2] })],
];
/** A dashboard's manifest: "<field>: <message> (dashboard.<rule>)", "dashboard" for the whole (core/dashboards/dashboard.ts). */
const DASHBOARD_RULES: Rule[] = [
  [/^(\S*): .* \((dashboard\.[a-z0-9-]+)\)$/s, (m, c) => ({ field: m[1] === "dashboard" ? c.base : at(c, m[1]), rule: m[2] })],
];
/** Rules any kind may give (a file, the shape); an app adds its own with `registerExplain({ common })`. */
const COMMON_RULES: Rule[] = [
  [/^not found: /, (_, c) => ({ field: c.base, rule: "file.found" })],
  [/^not JSON: /, (_, c) => ({ field: c.base, rule: "file.json" })],
  [/^not readable as /, (_, c) => ({ field: c.base, rule: "file.shape" })],
  [/^not an object/, (_, c) => ({ field: c.base, rule: "file.object" })],
  [/^schema: (unknown schema|no schema field)/, (_, c) => ({ field: at(c, "schema"), rule: "file.schema" })],
  [/^no folder given/, (_, c) => ({ field: c.base, rule: "env.chart-folder" })],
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

// alta.app/0.1: every message of core/apps/app.ts ends with its rule id in brackets; the field is the path it starts with.
const APP_RULES: Rule[] = [[/\((app\.[a-z-]+)\)$/, (m, c) => ({ field: at(c, /^([A-Za-z]+(?:\[\d+\])?(?:\.[A-Za-z]+)?)/.exec(m.input ?? "")?.[1] ?? ""), rule: m[1] })]];

// The knowledge of a space (core/knowledge/): every message ends with its rule; the field is the path it starts with.
const KNOWLEDGE_RULES: Rule[] = [[/^(\S*): .* \(((?:profile|document)\.[a-z-]+)\)$/s, (m, c) => ({ field: ["profile", "header", "body"].includes(m[1]) ? c.base : at(c, m[1]), rule: m[2] })]];

const TABLES: Record<string, Rule[]> = {
  steps: STEP_RULES, chart: CHART_RULES, catalog: CATALOG_RULES, license: LICENSE_RULES, index: INDEX_RULES, repos: REPOS_RULES, system: SYSTEM_RULES, spaces: SPACES_RULES, decisions: DECISIONS_RULES, agreements: DECISIONS_RULES, thread: THREAD_RULES, dashboard: DASHBOARD_RULES, memory: MEMORY_RULES, flow: FLOW_RULES, app: APP_RULES,
  profile: KNOWLEDGE_RULES, document: KNOWLEDGE_RULES, unknown: [],
};

/** A way to locate a message before the tables of its kind (a document nested in another): undefined when it does not apply. */
export type Locate = (kind: string, message: string, c: Ctx, locate: (kind: string, message: string, c: Ctx) => Hit & { guide: string }) => (Hit & { guide: string }) | undefined;
const LOCATES: Locate[] = [];
/** Tried after the tables of a kind, before the common rules (an app's own rules on a part of a protocol document). */
const AFTER: Locate[] = [];

/** What an app teaches explain(): the rules of its kinds, their pages, nested documents, rules any kind may give,
 *  where steps are held, and the page of its extension's rules by their prefix. */
export interface ExplainScope {
  tables?: Record<string, Rule[]>;
  guides?: Record<string, string>;
  rulePages?: Record<string, string>;
  locate?: Locate;
  after?: Locate;
  common?: Rule[];
  owners?: ((c: Ctx, id: string) => StepOwner | undefined)[];
}
const SCOPES = new Set<ExplainScope>();
export function registerExplain(scope: ExplainScope): void {
  if (SCOPES.has(scope)) return;
  SCOPES.add(scope);
  Object.assign(TABLES, scope.tables ?? {});
  Object.assign(GUIDES, scope.guides ?? {});
  for (const [prefix, page] of Object.entries(scope.rulePages ?? {})) RULE_GUIDES.set(prefix, page);
  if (scope.locate) LOCATES.push(scope.locate);
  if (scope.after) AFTER.push(scope.after);
  // An app's common rules come before the protocol's catch-all for `support`.
  if (scope.common) COMMON_RULES.splice(COMMON_RULES.length - 1, 0, ...scope.common);
  OWNERS.push(...(scope.owners ?? []));
}

function locate(kind: string, message: string, c: Ctx): Hit & { guide: string } {
  for (const f of LOCATES) { const hit = f(kind, message, c, locate); if (hit) return hit; }
  for (const [re, f] of TABLES[kind] ?? []) {
    const m = message.match(re);
    if (!m) continue;
    const hit = f(m, c);
    return { ...hit, guide: hit.guide ?? GUIDES[kind] ?? GUIDES.unknown };
  }
  for (const f of AFTER) { const hit = f(kind, message, c, locate); if (hit) return hit; }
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
