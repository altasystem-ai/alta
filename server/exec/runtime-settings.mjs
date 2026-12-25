// Repair runtime.settings (docs/standards/alta-chart-extensions-0.2.md §13, alta-runtime-0.1 §3.9): the runtime can no longer read its
// own settings, and the last ones that worked are put back, through the adapter's verb `repair { kind: "runtime.settings" }`.
// The adapter refuses, changing nothing, while the settings are read or when no earlier ones are known.

import { routed } from "../runtimes/route.mjs";

export default routed("runtime.settings", "repair", () => ({ kind: "runtime.settings", args: {} }));
