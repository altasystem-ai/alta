// Repair runtime.link (docs/standards/alta-chart-extensions-0.2.md §13, RFC 0048): Alta's own plugin put back in the machine's
// runtime, through the adapter's verb `repair { kind: "runtime.link" }`. Nothing to undo by itself.

import { routed } from "../runtimes/route.mjs";

export default routed("runtime.link", "repair", () => ({ kind: "runtime.link", args: {} }));
