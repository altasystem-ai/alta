// Executor automation.run: runs one automation of the runtime now and waits for it, through the bound runtime's verb
// `automation.set` (state once; alta-runtime §4). It may send a message or cost a model call: capability `ask`.

import { boundRuntime } from "../runtimes/index.mjs";
import { automationOwner } from "../runtimes/render-input.mjs";
import { routed } from "../runtimes/route.mjs";

export default routed("automation.run", "automation.set", a => ({ ...automationOwner(a.key), key: a.key, state: "once" }), a => boundRuntime(automationOwner(a?.key)?.chart));
