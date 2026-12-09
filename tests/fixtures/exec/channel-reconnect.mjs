// Test executor (tests/runs.test.ts) under the id channel.reconnect (a row of the table with no file in server/exec/),
// without `validate`: the engine refuses to plan it.

export default {
  id: "channel.reconnect",
  plan() { return { summary: "nothing" }; },
  async run() { return { ok: true }; },
};
