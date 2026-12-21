// Executors automation.enable and automation.disable: turn one automation of the runtime on or off, through the bound
// runtime's verb `automation.set` (state on, off; alta-runtime §4). The undo puts it back as it was. Proof: the
// `automation { key, enabled }` check. A step that names a project (RFC 0047) makes that project's automation, or
// takes it away: server/projects/automation.mjs.

import { boundRuntime } from "../runtimes/index.mjs";
import { automationOwner } from "../runtimes/render-input.mjs";
import { routed } from "../runtimes/route.mjs";
import { projectDisable, projectEnable } from "../projects/automation.mjs";

// The input names the automation's chart and agent (alta-runtime §3): found among the installed charts by its key.
const toggle = (id, state) => routed(id, "automation.set", a => ({ ...automationOwner(a.key), key: a.key, state }), a => boundRuntime(automationOwner(a?.key)?.chart));
/** Each method is the project's when the step names one, else the runtime's own. */
const make = (id, state, ofProject) => {
  const plain = toggle(id, state);
  const pick = a => (a?.project !== undefined ? ofProject : plain);
  return {
    id,
    // The project it acts for (RFC 0033): its run holds that project besides the machine.
    where: a => (a?.project !== undefined ? { space: a.space ?? "default", project: a.project } : {}),
    ...Object.fromEntries(["validate", "probe", "plan", "run", "verify", "undo"].map(m => [m, (a, ...rest) => pick(a)[m](a, ...rest)])),
  };
};

export default {
  ids: ["automation.enable", "automation.disable"],
  byId: { "automation.enable": make("automation.enable", "on", projectEnable), "automation.disable": make("automation.disable", "off", projectDisable) },
};
