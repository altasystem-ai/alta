// Test executor (tests/runs.test.ts) under the id mac.open-pane (card "none", writes nothing): notes the pane it
// would open in the test's temporary folder (env.openedFile), and opens nothing.

import { appendFileSync } from "node:fs";

export default {
  id: "mac.open-pane",
  validate() { return []; },
  plan(a) { return { summary: `Open the ${a.pane} settings` }; },
  async run(a, { env }) { appendFileSync(env.openedFile, a.pane + "\n"); return { ok: true, opened: a.pane }; },
};
