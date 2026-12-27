// What `alta lint` says under a problem, beyond the rule: the validator's own words for this case (`detail`), where it
// is in the author's terms (`where`: the step, and what holds it), and a hint read from the file itself (`hint`: the
// inputs this step has, the arguments its executor takes, the steps that can prove it, the executor meant). The CLI
// prints them; the author MCP returns them with each problem. Pure.

import { EXECUTOR_IDS } from "../../../core/runs/executors";
import { DOCS_URL } from "./rules";
import { checkTypeIds } from "../../../core/steps/checks";
import { stepKindIds, stepProof } from "../../../core/steps/step";
import type { Problem } from "./explain";
import { CHECK_TYPES, executorParams, type ParamInfo } from "./steps";

/** Rules whose summary lists several causes: the validator's message says which one it is. An app adds its own
 *  (`registerSpecific`). */
const SPECIFIC: RegExp[] = [/^(chart\.core|external\.signin)$/, /^(step\.(input|inputs|proven-by|run-|manual|human|words)|check\.|step\.per-os)/];
export function registerSpecific(re: RegExp): void { if (!SPECIFIC.some(x => String(x) === String(re))) SPECIFIC.push(re); }

export interface ProblemContext {
  /** The validator's message for this case, without the step (and what holds it) it starts with. */
  detail?: string;
  /** "step name of core.x.welcome": the step, and the id of what holds it. */
  where?: string;
  /** One sentence read from the file: what the author can write here. */
  hint?: string;
}

type Doc = any;

/** The value at a field path such as `steps[2].run.args.name` (undefined when absent). */
export function atField(doc: Doc, field: string): Doc {
  const parts = field.match(/[^.[\]]+|\[\d+\]|\["[^"]*"\]/g) ?? [];
  let x = doc;
  for (const p of parts) {
    if (x == null) return undefined;
    x = p.startsWith("[\"") ? x[p.slice(2, -2)] : p.startsWith("[") ? x[Number(p.slice(1, -1))] : x[p];
  }
  return x;
}

/** The step a field is in, and what holds it (the object of its `steps` list), when it is in one. */
function stepOf(doc: Doc, field: string): { owner?: Doc; step?: Doc } {
  const m = /^(.*?)\.?steps\[\d+\]/.exec(field);
  if (!m) return {};
  const owner = m[1] ? atField(doc, m[1]) : doc;
  return { owner, step: atField(doc, m[0]) };
}

const param = (p: ParamInfo) => `${p.name} (${p.values ? p.values.join(" | ") : p.kind}${p.max !== undefined && p.kind === "text" ? `, at most ${p.max} characters` : ""}${p.required ? "" : ", optional"})`;

/** Edit distance, for "did you mean". */
function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
export function closest(word: string, list: readonly string[]): string | undefined {
  let best: string | undefined, score = Infinity;
  for (const w of list) { const s = distance(word, w); if (s < score) { score = s; best = w; } }
  return best !== undefined && score <= Math.max(2, Math.floor(word.length / 3)) ? best : undefined;
}

const runOf = (step: Doc): Doc => {
  const r = step?.run;
  if (!r || typeof r !== "object") return undefined;
  return typeof r.do === "string" ? r : Object.values(r).find((x: Doc) => typeof x?.do === "string");
};

/** The context of a problem in the document it was found in. */
export function problemContext(p: Problem, doc: unknown): ProblemContext {
  const out: ProblemContext = {};
  const { owner, step } = stepOf(doc, p.field);
  if (owner?.uid) out.where = step?.id ? `step ${step.id} of ${owner.uid}` : String(owner.uid);
  else if (step?.id) out.where = `step ${step.id}`;
  let stripped = p.message.replace(/^[^\s/:]+\/[^\s:]+: /, "");
  if (owner?.uid && stripped.startsWith(`${owner.uid}: `)) stripped = stripped.slice(owner.uid.length + 2);
  if (SPECIFIC.some(re => re.test(p.rule)) || /\d/.test(p.message)) out.detail = stripped;

  const run = runOf(step);
  const inputs: Doc[] = Array.isArray(step?.inputs) ? step.inputs : [];
  const listInputs = () => (inputs.length ? `this step's inputs: ${inputs.map(i => `${i?.id} (${i?.kind})`).join(", ")}` : "this step has no inputs: add one in \"inputs\", or write a literal value");
  const takes = (id: string) => {
    const ps = executorParams(id);
    return ps ? (ps.length ? `${id} takes ${ps.map(param).join(", ")}` : `${id} takes no argument: write "args": {}`) : undefined;
  };

  switch (p.rule) {
    case "step.input-ref":
      out.hint = /answer/.test(p.message) ? "an answer is written { \"answer\": \"answers.<key>\" }, the key a choice or an input saved" : listInputs();
      break;
    case "step.input-kind": {
      const t = run?.do ? takes(run.do) : undefined;
      out.hint = [t, /unknown kind/.test(p.message) ? "input kinds: text, choice, email, path, number, boolean, secret" : undefined].filter(Boolean).join("; ") || undefined;
      break;
    }
    case "step.input-secret": {
      const secretArgs = run?.do ? (executorParams(run.do) ?? []).filter(x => x.kind === "secret").map(x => x.name) : [];
      const takers = EXECUTOR_IDS.filter(id => (executorParams(id) ?? []).some(x => x.kind === "secret"));
      const field = /a secret has no (\w+)/.exec(p.message)?.[1];
      out.hint = /looks like a secret|is a secret/.test(p.message)
        ? `never write a key or a token in a file: ask for it with a secret input, on an executor that takes one (${takers.join(", ")})`
        : field ? `remove "${field}" from this input: the owner types a secret each time, and the program keeps it in its own store`
        : secretArgs.length
          ? `${run.do} takes its secret in ${secretArgs.join(", ")}: bind the secret input there, e.g. "${secretArgs[0]}": { "input": "<secret input id>" }`
          : run?.do ? `${run.do} takes no secret; executors that do: ${takers.join(", ")}` : undefined;
      break;
    }
    case "step.run-args":
      out.hint = run?.do ? takes(run.do) : undefined;
      break;
    case "step.run-executor": {
      const bad = String(run?.do ?? "");
      const near = bad ? closest(bad, EXECUTOR_IDS) : undefined;
      out.hint = `${near ? `did you mean ${near}? ` : ""}the closed list: ${DOCS_URL}/reference/standards/executors`;
      break;
    }
    case "step.run-card":
      out.hint = "helpers that change nothing: mac.open-pane, app.open, voice.say, runtime.read";
      break;
    case "step.proven-by": {
      const steps: Doc[] = Array.isArray(owner?.steps) ? owner.steps : [];
      const proofs = steps.filter(s => s?.id !== step?.id && stepProof(s ?? {})).map(s => s.id);
      out.hint = proofs.length ? `steps beside it with a proof: ${proofs.join(", ")}` : "no other step beside it has a proof: give this step its own check instead";
      break;
    }
    case "step.kind": {
      const bad = String(atField(doc, p.field) ?? "");
      // An app's kind met where the app is not registered: the message names the entry to import, no guess.
      const app = /a step kind of the app (\S+), not registered here \(import (\S+)/.exec(p.message);
      const near = bad && !app ? closest(bad, stepKindIds()) : undefined;
      out.hint = app ? `import ${app[2]} before checking: it registers the step kinds of ${app[1]}`
        : `${near ? `did you mean ${near}? ` : ""}the step kinds here: ${stepKindIds().join(", ")}`;
      break;
    }
    case "check.type": {
      const bad = String(atField(doc, p.field) ?? "");
      // An app's type met where the app is not registered: the message names the entry to import, no guess.
      const app = /a check type of the app (\S+), not registered here \(import (\S+)/.exec(p.message);
      const near = bad && !app ? closest(bad, checkTypeIds()) : undefined;
      out.hint = app ? `import ${app[2]} before checking: it registers the check types of ${app[1]}`
        : `${near ? `did you mean ${near}? ` : ""}the check types: ${DOCS_URL}/reference/standards/checks`;
      break;
    }
    default: {
      const m = /^check\.(\w+)$/.exec(p.rule);
      const info = m ? CHECK_TYPES.find(c => c.type === m[1]) : undefined;
      if (info) out.hint = `e.g. "check": ${JSON.stringify(info.example).replace(/,"/g, ", \"").replace(/":/g, "\": ")}`;
    }
  }
  return out;
}
