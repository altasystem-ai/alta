// Executor runtime.config-unset: takes one setting of the bound runtime out (a path of its manifest's `settings`, never
// a credential), so the runtime's own default applies again, through the adapter's helper `config.set` with `unset`
// (alta-runtime §4). A removal uses it to put back a setting that was not set before (alta-runtime §2.2a). The undo
// puts the value before back.

import { routed } from "../runtimes/route.mjs";

export default routed("runtime.config-unset", "config.set", a => ({ path: a.path, unset: true }));
