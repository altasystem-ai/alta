// Executor runtime.config-set: sets one setting of the bound runtime, a path of its manifest's `settings` (never a
// credential), through the adapter's helper `config.set` (alta-runtime §4). The plan runs the runtime's own dry run;
// the undo puts the value before back. Proof: the `config { path, equals }` check.

import { routed } from "../runtimes/route.mjs";

export default routed("runtime.config-set", "config.set", a => ({ path: a.path, value: a.value }));
