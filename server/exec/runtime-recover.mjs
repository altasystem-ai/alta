// Repair runtime.recover (docs/standards/alta-chart-extensions-0.2.md §13): the runtime's own recovery when its lock is held by a
// process that died, through the bound runtime's verb `repair { kind: "runtime.recover" }` (alta-runtime §4). The
// adapter refuses, changing nothing, when anything looks alive or busy. Nothing to undo.

import { routed } from "../runtimes/route.mjs";

export default routed("runtime.recover", "repair", () => ({ kind: "runtime.recover", args: {} }));
