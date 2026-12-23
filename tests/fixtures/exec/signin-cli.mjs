// Test executor (tests/runs.test.ts) under the id signin.cli (asks a code): signs in to nothing, waits until it is
// stopped (at most 5 seconds), as a sign-in does whose page was closed.

export default {
  id: "signin.cli",
  validate() { return []; },
  plan(a) { return { summary: `Sign in to ${a.tool}` }; },
  async run(_a, { signal }) {
    await new Promise(ok => {
      const t = setTimeout(ok, 5000);
      signal.addEventListener("abort", () => { clearTimeout(t); ok(undefined); }, { once: true });
    });
    return { ok: true };
  },
};
