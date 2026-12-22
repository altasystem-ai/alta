// The contract of the single Alta OS install script (`alta.install/0.1`), shared by the Mac (native, no Docker) and
// the cloud image (its Dockerfile runs the same script): plan §3.7 and decision P2. Interface only in P0b: the script
// itself lives in the engine (lot A), the Mac side calls it through `setup.alta-plan|apply|check` (D1, D2), the
// cloud image through its build (H1). Both read and check its JSON with the functions below.
//
// Command line, the same everywhere:
//   install.sh <part> plan  [--target macos|docker] --json     what would be done, writes nothing
//   install.sh <part> apply [--target macos|docker] --json     does it; idempotent (a second apply does nothing)
//   install.sh <part> check [--target macos|docker] --json     what is there, writes nothing
// Nothing chains by itself: the install plan runs the parts in order, with the owner's agreement.
// Environment: ALTA_HOME (default ~/.alta), ALTA_NONINTERACTIVE=1 (never prompts; fails with exit 4 instead).
// Never a secret in argv, env or output: a sign-in is the `llm.signin` executor's business, not this script's.
// Exit codes: see EXIT.
import type { Need, OS } from "../platform/platform";

export const INSTALL_SCHEMA = "alta.install/0.1";

/** The parts, each a separate, idempotent command (P2: "machine only" is the only mode). */
export type Part = "machine" | "mind" | "tools" | "memory" | "agents" | "map" | "modules" | "upkeep";
export const PARTS: readonly Part[] = ["machine", "mind", "tools", "memory", "agents", "map", "modules", "upkeep"];

export type Target = "macos" | "docker";
export const TARGETS: readonly Target[] = ["macos", "docker"];
/** The OS a target runs on (docker = the Linux image). */
export const TARGET_OS: Readonly<Record<Target, OS>> = { macos: "macos", docker: "linux" };

export type Verb = "plan" | "apply" | "check";

export const EXIT = { ok: 0, failed: 1, badArgs: 2, unsupported: 3, wouldPrompt: 4 } as const;

/** One thing a part does. `writes`: paths under ALTA_HOME or the user's home, shown on the plan card. */
export interface InstallStep { id: string; does: string; writes: string[]; needs?: Need[]; /** Already done: apply skips it. */ done?: boolean }

export interface PartPlan { schema: typeof INSTALL_SCHEMA; part: Part; target: Target; steps: InstallStep[] }
export interface PartCheck { schema: typeof INSTALL_SCHEMA; part: Part; target: Target; ok: boolean; present: string[]; missing: string[] }
export interface PartApply { schema: typeof INSTALL_SCHEMA; part: Part; target: Target; ok: boolean; did: string[]; skipped: string[]; error?: string }
export type InstallOutput = PartPlan | PartCheck | PartApply;

/** The argv of a call (the program is resolved by the server's `bins`, never from this). */
export function installArgs(part: Part, verb: Verb, target: Target): string[] {
  if (!PARTS.includes(part) || !TARGETS.includes(target) || !["plan", "apply", "check"].includes(verb)) throw new Error("bad install arguments");
  return [part, verb, "--target", target, "--json"];
}

const SECRETISH = /(\bsk-[a-z0-9]|api[_-]?key|password|token=|secret=)/i;
const ID = /^[a-z][a-z0-9.-]{1,47}$/;

/** Problems of an output of the script for this call (empty = the engine can trust its shape). */
export function checkInstallOutput(o: unknown, part: Part, verb: Verb, target: Target): string[] {
  const p: string[] = [];
  const x = o as Record<string, any>;
  if (!x || typeof x !== "object") return ["not an object"];
  if (x.schema !== INSTALL_SCHEMA) p.push(`schema must be ${INSTALL_SCHEMA}`);
  if (x.part !== part) p.push(`part must be ${part}`);
  if (x.target !== target) p.push(`target must be ${target}`);
  if (SECRETISH.test(JSON.stringify(x))) p.push("looks like it holds a secret");
  const strs = (v: unknown) => Array.isArray(v) && v.every(s => typeof s === "string");
  if (verb === "plan") {
    if (!Array.isArray(x.steps)) p.push("steps[] required");
    else for (const s of x.steps) {
      if (!ID.test(s?.id ?? "")) p.push(`step id "${s?.id}"`);
      if (typeof s?.does !== "string" || !s.does) p.push(`step ${s?.id}: does`);
      if (!strs(s?.writes)) p.push(`step ${s?.id}: writes[]`);
      if (s?.writes?.some((w: string) => !/^(~|\$ALTA_HOME)\//.test(w))) p.push(`step ${s?.id}: writes only under ~/ or $ALTA_HOME/`);
    }
  } else if (verb === "check") {
    if (typeof x.ok !== "boolean" || !strs(x.present) || !strs(x.missing)) p.push("ok, present[], missing[] required");
    else if (x.ok !== (x.missing.length === 0)) p.push("ok must mean nothing is missing");
  } else {
    if (typeof x.ok !== "boolean" || !strs(x.did) || !strs(x.skipped)) p.push("ok, did[], skipped[] required");
    if (x.ok === false && typeof x.error !== "string") p.push("a failed apply says why (error)");
  }
  return p;
}
