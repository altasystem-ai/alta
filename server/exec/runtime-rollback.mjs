// Repair runtime.rollback (docs/standards/alta-chart-extensions-0.2.md §13, alta-runtime-0.1 §3.9): the runtime does not answer since a
// new version, and goes back to the last one that worked, through the adapter's verb `repair { kind: "runtime.rollback" }`.
// The adapter refuses, changing nothing, when no such version is known or when the version is not the cause.

import { routed } from "../runtimes/route.mjs";

export default routed("runtime.rollback", "repair", () => ({ kind: "runtime.rollback", args: {} }));
