// Executors automation.enable and automation.disable: turn one automation of the runtime on or off, through the bound
// runtime's verb `automation.set` (state on, off; alta-runtime §4). The undo puts it back as it was. Proof: the
// `automation { key, enabled }` check. A step that names a chart is that chart's own: an automation of a project (RFC
// 0047) or of the machine's main agent, which it makes or takes away: server/automations/made.mjs.

import { boundRuntime } from "../runtimes/index.mjs";
import { automationOwner } from "../runtimes/render-input.mjs";
import { routed } from "../runtimes/route.mjs";
import { isPaused } from "../automations/paused.mjs";
import { madeDisable, madeEnable } from "../automations/made.mjs";

// The input names the automation's chart and agent (alta-runtime §3): found among the installed charts by its key.
const toggle = (id, state) => routed(id, "automation.set", a => ({ ...automationOwner(a.key), key: a.key, state }), a => boundRuntime(automationOwner(a?.key)?.chart));
/** Each method makes or removes the automation when the step names its chart, else turns the runtime's own. */
const make = (id, state, made) => {
  const turn = toggle(id, state);
  // One the owner turned off stays off (automations/paused.mjs): its step, run again by an update, has nothing to turn on.
  const held = a => state === "on" && isPaused(a?.key);
  const plain = { ...turn,
    run: async (a, ctx) => (held(a) ? { ok: true, paused: true } : turn.run(a, ctx)),
    verify: async a => (held(a) ? { ok: true } : turn.verify(a)),
    undo: async (a, ctx) => (ctx?.result?.paused ? { ok: true } : turn.undo(a, ctx)) };
  const pick = a => (a?.chart !== undefined ? made : plain);
  return {
    id,
    // The project it acts for (RFC 0033): its run holds that project besides the machine.
    where: a => (a?.project !== undefined ? { space: a.space ?? "default", project: a.project } : {}),
    ...Object.fromEntries(["validate", "probe", "plan", "run", "verify", "undo"].map(m => [m, (a, ...rest) => pick(a)[m](a, ...rest)])),
  };
};

export default {
  ids: ["automation.enable", "automation.disable"],
  byId: { "automation.enable": make("automation.enable", "on", madeEnable), "automation.disable": make("automation.disable", "off", madeDisable) },
};
