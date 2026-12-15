// The abstract executors and checks (docs/standards/alta-runtime-0.1.md §4): each file of server/exec and server/checks
// that acts on the runtime is one line of `routed` or `routedCheck`. It finds the runtime the step's chart is bound to
// (`args.chart`, else the machine's runtime) and calls the adapter's verb in the mode the run engine asks for. Nothing
// runtime-specific lives here: the card, the argv, the undo and the archive are the adapter's.

import { boundRuntime, call, forgetInstalled } from "./index.mjs";
import { executorInfo } from "../runs/registry.mjs";

/**
 * An executor object (server/runs/engine.mjs) whose every method is the verb `verb` of the bound runtime. `fields(args)`
 * gives the verb's abstract input (§3); the step itself always goes with it (`step: { do, args }`). `runtimeOf(args)`
 * picks the runtime when the step names one (runtime.install).
 * @param {string} id
 * @param {string} verb
 * @param {(args: any) => object} [fields]
 * @param {(args: any) => string} [runtimeOf]
 */
export function routed(id, verb, fields = () => ({}), runtimeOf = a => boundRuntime(a?.chart, a?.space)) {
  const info = executorInfo(id);
  const input = a => ({ ...fields(a ?? {}), step: { do: id, args: a ?? {} } });
  const ex = {
    id,
    validate: a => call(runtimeOf(a), verb, input(a), "validate"),
    probe: (a, env) => call(runtimeOf(a), verb, input(a), "probe", { env }),
    plan: (a, probe, env) => call(runtimeOf(a), verb, { ...input(a), probe: probe ?? null }, "plan", { env }),
    run: async (a, ctx = {}) => {
      try { return await call(runtimeOf(a), verb, input(a), "apply", ctx); } finally { if (verb === "runtime.install" || verb === "runtime.update") forgetInstalled(); }
    },
    verify: a => call(runtimeOf(a), verb, input(a), "check"),
  };
  if (info?.undo === "auto" || info?.undo === "archive") {
    ex.undo = (a, ctx = {}) => call(runtimeOf(a), verb, { ...input(a), result: ctx.result ?? null, kept: ctx.state ?? null }, "undo", ctx);
  }
  return ex;
}

/** A check of the closed list answered by the bound runtime's `check` verb; one it does not answer is unverifiable. */
export async function routedCheck(k, env, via = "") {
  try {
    return await call(boundRuntime(env?.chart), "check", { ...k, via }, "check", { env });
  } catch (e) {
    return { status: "unverifiable", detail: `check type ${k?.type} is not answered by this runtime${via}` };
  }
}
