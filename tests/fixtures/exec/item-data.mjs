// Test executor (tests/runs.test.ts) under the id item.data, without `validate`: the engine refuses to plan it.

export default {
  id: "item.data",
  plan() { return { summary: "nothing" }; },
  async run() { return { ok: true }; },
};
