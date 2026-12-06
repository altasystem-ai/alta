// Executors automation.enable and automation.disable: turn one automation of the runtime on or off, through the bound
// runtime's verb `automation.set` (state on, off; alta-runtime §4). The undo puts it back as it was. Proof: the
// `automation { key, enabled }` check.

import { boundRuntime } from "../runtimes/index.mjs";
import { automationOwner } from "../runtimes/render-input.mjs";
import { routed } from "../runtimes/route.mjs";

// The input names the automation's chart and agent (alta-runtime §3): found among the installed charts by its key.
const make = (id, state) => routed(id, "automation.set", a => ({ ...automationOwner(a.key), key: a.key, state }), a => boundRuntime(automationOwner(a?.key)?.chart));

export default {
  ids: ["automation.enable", "automation.disable"],
  byId: { "automation.enable": make("automation.enable", "on"), "automation.disable": make("automation.disable", "off") },
};
