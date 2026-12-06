// Test executor (tests/runs.test.ts) under the id connector.connect: its program is never installed, so the card
// says what installs it (the table's `installs`), and the run is refused.

export default {
  id: "connector.connect",
  validate() { return []; },
  probe() { return { installed: false }; },
  plan() { return { summary: "Connect a Google account" }; },
  async run() { throw new Error("must not run"); },
};
