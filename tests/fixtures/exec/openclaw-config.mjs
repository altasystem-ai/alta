// Test executor (tests/runs.test.ts) under the id openclaw.config-set, with undo "auto": it sets a key of a JSON file
// of the test's temporary folder (env.stateFile), keeps the old value for the undo, and the undo puts it back.
// Nothing here touches OpenClaw.

import { existsSync, readFileSync, writeFileSync } from "node:fs";

const read = f => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {});

export default {
  id: "openclaw.config-set",
  validate(a) { return a.value === "refuse-me" ? ["value refused by the executor"] : []; },
  probe(a, env) { writeFileSync(env.stateFile + ".probed", "1"); return { installed: true }; },
  plan(a) { return { summary: `Set ${a.path}`, writes: [`${a.path} in the test file`] }; },
  async run(a, { env, keep, log }) {
    const cfg = read(env.stateFile);
    keep({ had: Object.hasOwn(cfg, a.path), old: cfg[a.path] });
    cfg[a.path] = a.value;
    writeFileSync(env.stateFile, JSON.stringify(cfg));
    log("set", { path: a.path });
    return { ok: true };
  },
  async undo(a, { env, state, log }) {
    if (env.failUndo?.()) return { ok: false, error: "could not put it back" };
    const cfg = read(env.stateFile);
    if (state.had) cfg[a.path] = state.old; else delete cfg[a.path];
    writeFileSync(env.stateFile, JSON.stringify(cfg));
    log("put back", { path: a.path });
    return { ok: true };
  },
};
